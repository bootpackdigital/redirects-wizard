import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";

const gunzipAsync = promisify(gunzip);

/** Most page URLs a single sitemap import adds. */
export const MAX_SITEMAP_URLS = 500;
/** Most child sitemaps fetched from one sitemap index. */
export const MAX_CHILD_SITEMAPS = 25;
/** Largest response body read from the network (before decompression). */
const MAX_DOWNLOAD_BYTES = 10 * 1024 * 1024;
/** Largest decompressed sitemap (the sitemaps.org limit is 50 MB). */
const MAX_XML_BYTES = 50 * 1024 * 1024;
/** Longest <loc> value considered; anything longer is not a real page URL. */
const MAX_LOC_LENGTH = 4096;
const MAX_REDIRECTS = 5;
/** Time allowed for any one request (DNS lookup, headers and body). */
const REQUEST_TIMEOUT_MS = 10_000;
/** Time allowed for the whole import, across every redirect and child sitemap. */
const IMPORT_TIMEOUT_MS = 30_000;

/** A problem with the sitemap whose message is safe to show the user. */
export class SitemapError extends Error {
    override name = "SitemapError";
}

export type SitemapResult = {
    /** Deduplicated, normalized page URLs, at most MAX_SITEMAP_URLS. */
    urls: string[];
    /** True when the sitemap held more pages than were returned. */
    truncated: boolean;
    /** Child sitemaps that could not be read (index files only). */
    failedSitemaps: string[];
    /** True when the index listed child sitemaps that were never fetched. */
    skippedSitemaps: boolean;
};

export type SitemapFetchOptions = {
    /** Resolves a hostname to its IP addresses. Override in tests. */
    resolveHost?: (hostname: string) => Promise<string[]>;
    fetch?: typeof fetch;
};

type ResolvedOptions = Required<SitemapFetchOptions> & { deadline: AbortSignal };

const blockedAddresses = new BlockList();
for (const [network, prefix] of [
    ["0.0.0.0", 8], // "this" network
    ["10.0.0.0", 8], // private
    ["100.64.0.0", 10], // carrier-grade NAT
    ["127.0.0.0", 8], // loopback
    ["169.254.0.0", 16], // link-local, incl. cloud metadata endpoints
    ["172.16.0.0", 12], // private
    ["192.0.0.0", 24], // IETF protocol assignments
    ["192.0.2.0", 24], // documentation
    ["192.88.99.0", 24], // 6to4 relay anycast
    ["192.168.0.0", 16], // private
    ["198.18.0.0", 15], // benchmarking
    ["198.51.100.0", 24], // documentation
    ["203.0.113.0", 24], // documentation
    ["224.0.0.0", 3], // multicast, reserved, broadcast
] as const) {
    blockedAddresses.addSubnet(network, prefix, "ipv4");
}
// IPv4-mapped addresses (::ffff:a.b.c.d) are matched against the IPv4 rules
// above by BlockList itself.
for (const [network, prefix] of [
    ["::", 96], // unspecified, loopback and deprecated IPv4-compatible
    ["::ffff:0:0:0", 96], // IPv4-translated (RFC 2765)
    ["64:ff9b::", 96], // NAT64 (embeds an IPv4 address)
    ["64:ff9b:1::", 48], // local-use NAT64
    ["100::", 64], // discard
    ["2001::", 23], // IETF protocol assignments, incl. Teredo
    ["2001:db8::", 32], // documentation
    ["2002::", 16], // 6to4 (embeds an IPv4 address)
    ["fc00::", 7], // unique local
    ["fe80::", 10], // link-local
    ["fec0::", 10], // deprecated site-local
    ["ff00::", 8], // multicast
] as const) {
    blockedAddresses.addSubnet(network, prefix, "ipv6");
}

/** True for loopback, private, link-local and other non-public addresses. */
export function isPrivateAddress(address: string) {
    const family = isIP(address);
    if (family === 4) return blockedAddresses.check(address, "ipv4");
    if (family === 6) return blockedAddresses.check(address, "ipv6");
    // Not an IP address at all: refuse rather than guess.
    return true;
}

async function defaultResolveHost(hostname: string) {
    const results = await lookup(hostname, { all: true, verbatim: true });
    return results.map((result) => result.address);
}

function timeoutReason(signal: AbortSignal, deadline: AbortSignal) {
    return deadline.aborted
        ? "the import took too long"
        : signal.aborted
          ? "the request timed out"
          : "the connection failed";
}

/** Rejects with a SitemapError when `signal` aborts before `promise` settles. */
function raceSignal<T>(promise: Promise<T>, signal: AbortSignal, message: () => string) {
    return new Promise<T>((resolve, reject) => {
        if (signal.aborted) return reject(new SitemapError(message()));
        const onAbort = () => reject(new SitemapError(message()));
        signal.addEventListener("abort", onAbort, { once: true });
        promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", onAbort));
    });
}

/**
 * Throws a SitemapError unless `url` is an http(s) URL whose host resolves
 * only to public addresses, and returns the address to connect to. Every
 * address is checked so a hostname with one public and one private record
 * cannot slip through.
 */
async function resolvePublicAddress(url: URL, options: ResolvedOptions, signal: AbortSignal) {
    if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new SitemapError("Sitemap URLs must start with http:// or https://.");
    }
    if (url.username || url.password) {
        throw new SitemapError("Sitemap URLs cannot include a username or password.");
    }

    const hostname = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
    if (!hostname || hostname === "localhost" || hostname.endsWith(".localhost")) {
        throw new SitemapError("Sitemap URLs must point to a public website.");
    }

    let addresses: string[];
    if (isIP(hostname)) {
        addresses = [hostname];
    } else {
        try {
            addresses = await raceSignal(
                options.resolveHost(hostname),
                signal,
                () => `Could not look up ${hostname}: ${timeoutReason(signal, options.deadline)}.`,
            );
        } catch (error) {
            if (error instanceof SitemapError) throw error;
            throw new SitemapError(`Could not find the host ${hostname}.`);
        }
    }

    if (!addresses.length || addresses.some(isPrivateAddress)) {
        throw new SitemapError("Sitemap URLs must point to a public website.");
    }

    return addresses[0];
}

async function readLimited(response: Response, maxBytes: number) {
    const declared = Number(response.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > maxBytes) {
        await response.body?.cancel().catch(() => {});
        throw new SitemapError("The sitemap is too large to import.");
    }
    if (!response.body) return new Uint8Array();

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxBytes) {
            await reader.cancel().catch(() => {});
            throw new SitemapError("The sitemap is too large to import.");
        }
        chunks.push(value);
    }

    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
    }
    return bytes;
}

const isGzip = (bytes: Uint8Array) => bytes[0] === 0x1f && bytes[1] === 0x8b;

async function decodeBody(bytes: Uint8Array) {
    // Gzip arrives either as Content-Encoding (fetch is told not to unpack
    // it, so the download cap applies to compressed bytes) or as a raw .xml.gz
    // file, and occasionally as both. Unpack up to two layers.
    for (let layer = 0; layer < 2 && isGzip(bytes); layer++) {
        try {
            bytes = await gunzipAsync(bytes, { maxOutputLength: MAX_XML_BYTES });
        } catch (error) {
            if (
                error instanceof RangeError ||
                (error as { code?: string })?.code === "ERR_BUFFER_TOO_LARGE"
            ) {
                throw new SitemapError("The sitemap is too large to import.");
            }
            throw new SitemapError("The sitemap looks gzipped but could not be decompressed.");
        }
    }
    return new TextDecoder().decode(bytes);
}

/**
 * Downloads one sitemap. Each hop is resolved, checked against the SSRF
 * guard, and then fetched from the checked IP address (with the original
 * Host header and TLS server name), so a DNS answer that changes between the
 * check and the connection cannot redirect the request to an internal host.
 */
async function downloadSitemap(sitemapUrl: string, options: ResolvedOptions): Promise<string> {
    let current = new URL(sitemapUrl);

    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
        const signal = AbortSignal.any([AbortSignal.timeout(REQUEST_TIMEOUT_MS), options.deadline]);
        const address = await resolvePublicAddress(current, options, signal);
        const hostname = current.hostname.replace(/^\[|\]$/g, "");

        const target = new URL(current);
        target.hostname = isIP(address) === 6 ? `[${address}]` : address;

        try {
            const response = await options.fetch(target, {
                redirect: "manual",
                signal,
                decompress: false,
                ...(current.protocol === "https:" && !isIP(hostname)
                    ? { tls: { serverName: hostname } }
                    : {}),
                headers: {
                    host: current.host,
                    accept: "application/xml,text/xml,application/gzip,text/plain;q=0.9,*/*;q=0.8",
                    "accept-encoding": "gzip",
                    "user-agent": "RedirectsWizard/1.0 (+https://redirectswizard.com)",
                },
            } as RequestInit);

            const location = response.headers.get("location");
            if (response.status >= 300 && response.status < 400 && location) {
                await response.body?.cancel().catch(() => {});
                try {
                    current = new URL(location, current);
                } catch {
                    throw new SitemapError(`${current.toString()} redirected to an invalid URL.`);
                }
                continue;
            }

            if (!response.ok) {
                await response.body?.cancel().catch(() => {});
                throw new SitemapError(`${current.toString()} returned HTTP ${response.status}.`);
            }

            return await decodeBody(await readLimited(response, MAX_DOWNLOAD_BYTES));
        } catch (error) {
            if (error instanceof SitemapError) throw error;
            throw new SitemapError(
                `Could not fetch ${current.toString()}: ${timeoutReason(signal, options.deadline)}.`,
            );
        }
    }

    throw new SitemapError(`${sitemapUrl} redirected too many times.`);
}

function decodeXmlText(value: string) {
    let text = "";
    let rest = value;
    // Unwrap CDATA sections wherever they appear and decode entities elsewhere.
    for (;;) {
        const start = rest.indexOf("<![CDATA[");
        if (start === -1) {
            text += decodeEntities(rest);
            break;
        }
        const end = rest.indexOf("]]>", start + 9);
        if (end === -1) return "";
        text += decodeEntities(rest.slice(0, start)) + rest.slice(start + 9, end);
        rest = rest.slice(end + 3);
    }
    return text;
}

function decodeEntities(value: string) {
    return value.replace(
        /&(#x[0-9a-f]{1,6}|#\d{1,7}|amp|lt|gt|quot|apos);/gi,
        (match, entity: string) => {
            const lower = entity.toLowerCase();
            if (lower.startsWith("#")) {
                const codePoint = lower.startsWith("#x")
                    ? Number.parseInt(lower.slice(2), 16)
                    : Number.parseInt(lower.slice(1), 10);
                try {
                    return String.fromCodePoint(codePoint);
                } catch {
                    return match;
                }
            }
            return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[lower] ?? match;
        },
    );
}

/**
 * Turns a <loc> value into a canonical http(s) URL with no fragment, or null.
 * Whitespace and control characters (never valid in a URL) are dropped, and
 * the WHATWG serializer percent-encodes anything else unsafe.
 */
export function normalizeSitemapLocation(value: string) {
    // eslint-disable-next-line no-control-regex
    const cleaned = value.replace(/[\s\u0000-\u001f\u007f]+/g, "");
    if (!cleaned) return null;
    try {
        const url = new URL(cleaned);
        if (url.protocol !== "http:" && url.protocol !== "https:") return null;
        url.hash = "";
        return url.toString();
    } catch {
        return null;
    }
}

function stripComments(text: string) {
    let result = "";
    let index = 0;
    for (;;) {
        const start = text.indexOf("<!--", index);
        if (start === -1) return result + text.slice(index);
        result += text.slice(index, start);
        const end = text.indexOf("-->", start + 4);
        if (end === -1) return result;
        index = end + 3;
    }
}

export type ParsedSitemap =
    | { kind: "urlset"; locations: string[] }
    | { kind: "index"; locations: string[] };

/**
 * Parses a sitemap (urlset), sitemap index, or plain-text sitemap in linear
 * time. Only <loc> elements that are direct children of a <url> or <sitemap>
 * entry, in the same namespace prefix as the root element, are read, so
 * image:loc, video:content_loc and xhtml:link alternates are ignored.
 */
export function parseSitemap(body: string): ParsedSitemap {
    const text = stripComments(body.replace(/^\uFEFF/, "")).trim();

    // [^<>]* stops at the next "<", so an unterminated tag never makes the
    // scan revisit the rest of the document.
    const tagPattern = /<(\/?)([A-Za-z_][\w.-]*(?::[A-Za-z_][\w.-]*)?)[^<>]*?(\/?)>/g;
    let kind: ParsedSitemap["kind"] | null = null;
    let prefix = "";
    let depth = 0;
    let inEntry = false;
    let locStart = -1;
    let locName = "";
    const locations: string[] = [];

    for (const match of text.matchAll(tagPattern)) {
        const [whole, closing, qualifiedName, selfClosing] = match;
        const colon = qualifiedName.indexOf(":");
        const tagPrefix = colon === -1 ? "" : qualifiedName.slice(0, colon);
        const localName = qualifiedName.slice(colon + 1).toLowerCase();

        if (!kind) {
            if (!closing && (localName === "urlset" || localName === "sitemapindex")) {
                kind = localName === "urlset" ? "urlset" : "index";
                prefix = tagPrefix;
                depth = 1;
            }
            continue;
        }

        // Inside <loc>: wait for its closing tag and ignore everything else.
        if (locStart !== -1) {
            if (closing && qualifiedName === locName) {
                const raw = text.slice(locStart, match.index);
                if (raw.length <= MAX_LOC_LENGTH) locations.push(decodeXmlText(raw));
                locStart = -1;
            }
            continue;
        }
        if (selfClosing) continue;

        const ours = tagPrefix === prefix;
        const entryName = kind === "urlset" ? "url" : "sitemap";

        if (closing) {
            if (depth === 2 && ours && localName === entryName) inEntry = false;
            depth--;
            continue;
        }

        depth++;
        if (depth === 2 && ours && localName === entryName) {
            inEntry = true;
        } else if (depth === 3 && inEntry && ours && localName === "loc") {
            locStart = match.index + whole.length;
            locName = qualifiedName;
            depth--; // its closing tag is consumed above
        }
    }

    if (kind) return { kind, locations };

    // sitemaps.org also allows a plain-text file with one URL per line.
    if (!text.startsWith("<")) {
        const lines = text
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean);
        if (lines.length && lines.every((line) => normalizeSitemapLocation(line) !== null)) {
            return { kind: "urlset", locations: lines };
        }
    }

    throw new SitemapError("That file doesn't look like a sitemap.");
}

/**
 * Fetches a sitemap (following one level of sitemap index) and returns the
 * deduplicated page URLs it lists, capped at MAX_SITEMAP_URLS.
 */
export async function fetchSitemapUrls(
    sitemapUrl: string,
    options: SitemapFetchOptions = {},
): Promise<SitemapResult> {
    const rootUrl = normalizeSitemapLocation(sitemapUrl);
    if (!rootUrl) {
        throw new SitemapError("Enter a valid sitemap URL including http:// or https://.");
    }

    const resolved: ResolvedOptions = {
        resolveHost: options.resolveHost ?? defaultResolveHost,
        fetch: options.fetch ?? fetch,
        deadline: AbortSignal.timeout(IMPORT_TIMEOUT_MS),
    };

    const seen = new Set<string>();
    const urls: string[] = [];
    let truncated = false;

    const collect = (locations: string[]) => {
        for (const location of locations) {
            const url = normalizeSitemapLocation(location);
            if (!url) continue;
            const key = url.endsWith("/") ? url.slice(0, -1) : url;
            if (seen.has(key)) continue;
            if (urls.length >= MAX_SITEMAP_URLS) {
                truncated = true;
                return;
            }
            seen.add(key);
            urls.push(url);
        }
    };

    const root = parseSitemap(await downloadSitemap(rootUrl, resolved));
    if (root.kind === "urlset") {
        collect(root.locations);
        return { urls, truncated, failedSitemaps: [], skippedSitemaps: false };
    }

    const children = [
        ...new Set(
            root.locations
                .map(normalizeSitemapLocation)
                .filter((url): url is string => url !== null),
        ),
    ];
    const failedSitemaps: string[] = [];
    let fetched = 0;

    for (const child of children) {
        // Stop once a page beyond the cap has been seen, or the time is up.
        if (truncated || fetched >= MAX_CHILD_SITEMAPS || resolved.deadline.aborted) break;
        fetched++;

        try {
            const parsed = parseSitemap(await downloadSitemap(child, resolved));
            // The protocol forbids nested indexes; skip rather than recurse.
            if (parsed.kind === "urlset") {
                collect(parsed.locations);
            } else {
                failedSitemaps.push(child);
            }
        } catch (error) {
            if (!(error instanceof SitemapError)) throw error;
            failedSitemaps.push(child);
        }
    }

    const skippedSitemaps = !truncated && fetched < children.length;

    if (!urls.length && failedSitemaps.length) {
        throw new SitemapError(
            `None of the sitemaps listed in the index could be read (${failedSitemaps.length} failed).`,
        );
    }

    return { urls, truncated, failedSitemaps, skippedSitemaps };
}
