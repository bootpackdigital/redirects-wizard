import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { gunzipSync } from "node:zlib";
import { isValidHttpUrl, withoutTrailingSlash } from "./redirects";

/** Most page URLs a single sitemap import adds. */
export const MAX_SITEMAP_URLS = 500;
/** Most child sitemaps fetched from one sitemap index. */
export const MAX_CHILD_SITEMAPS = 25;
/** Largest response body read from the network, compressed or not. */
const MAX_DOWNLOAD_BYTES = 10 * 1024 * 1024;
/** Largest decompressed sitemap (the sitemaps.org limit is 50 MB). */
const MAX_XML_BYTES = 50 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 15_000;

/** A problem with the sitemap whose message is safe to show the user. */
export class SitemapError extends Error {
    override name = "SitemapError";
}

export type SitemapResult = {
    /** Deduplicated page URLs, at most MAX_SITEMAP_URLS. */
    urls: string[];
    /** True when the sitemap held more pages than were returned. */
    truncated: boolean;
    /** Child sitemaps that could not be read (index files only). */
    failedSitemaps: string[];
    /** True when the index listed more child sitemaps than were fetched. */
    skippedSitemaps: boolean;
};

export type SitemapFetchOptions = {
    /** Resolves a hostname to its IP addresses. Override in tests. */
    resolveHost?: (hostname: string) => Promise<string[]>;
    fetch?: typeof fetch;
};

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
for (const [network, prefix] of [
    ["::", 128], // unspecified
    ["::1", 128], // loopback
    ["64:ff9b::", 96], // NAT64 (embeds an IPv4 address)
    ["64:ff9b:1::", 48], // local-use NAT64
    ["100::", 64], // discard
    ["2001::", 23], // IETF protocol assignments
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

/**
 * Throws a SitemapError unless `url` is an http(s) URL whose host resolves
 * only to public addresses. Every address is checked so a hostname with one
 * public and one private record cannot slip through.
 */
async function assertPublicHttpUrl(url: URL, resolveHost: (hostname: string) => Promise<string[]>) {
    if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new SitemapError("Sitemap URLs must start with http:// or https://.");
    }
    if (url.username || url.password) {
        throw new SitemapError("Sitemap URLs cannot include a username or password.");
    }

    const hostname = url.hostname.replace(/^\[|\]$/g, "");
    if (!hostname || hostname === "localhost" || hostname.endsWith(".localhost")) {
        throw new SitemapError("Sitemap URLs must point to a public website.");
    }

    let addresses: string[];
    if (isIP(hostname)) {
        addresses = [hostname];
    } else {
        try {
            addresses = await resolveHost(hostname);
        } catch {
            throw new SitemapError(`Could not find the host ${hostname}.`);
        }
    }

    if (!addresses.length || addresses.some(isPrivateAddress)) {
        throw new SitemapError("Sitemap URLs must point to a public website.");
    }
}

async function readLimited(response: Response, maxBytes: number) {
    const declared = Number(response.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > maxBytes) {
        await response.body?.cancel();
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
            await reader.cancel();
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

function decodeBody(bytes: Uint8Array) {
    // .xml.gz files are usually served as raw gzip rather than with a
    // Content-Encoding header, so detect them by their magic bytes.
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
        try {
            bytes = gunzipSync(bytes, { maxOutputLength: MAX_XML_BYTES });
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

/** Downloads one sitemap, re-checking every redirect hop against the SSRF guard. */
async function downloadSitemap(
    sitemapUrl: string,
    options: Required<SitemapFetchOptions>,
): Promise<string> {
    let current = new URL(sitemapUrl);

    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
        await assertPublicHttpUrl(current, options.resolveHost);

        let response: Response;
        try {
            response = await options.fetch(current, {
                redirect: "manual",
                signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
                headers: {
                    accept: "application/xml,text/xml,application/gzip,text/plain;q=0.9,*/*;q=0.8",
                    "user-agent": "RedirectsWizard/1.0 (+https://redirectswizard.com)",
                },
            });
        } catch (error) {
            const reason =
                error instanceof Error && error.name === "TimeoutError"
                    ? "the request timed out"
                    : "the site could not be reached";
            throw new SitemapError(`Could not fetch ${current.toString()}: ${reason}.`);
        }

        const location = response.headers.get("location");
        if (response.status >= 300 && response.status < 400 && location) {
            await response.body?.cancel();
            try {
                current = new URL(location, current);
            } catch {
                throw new SitemapError(`${current.toString()} redirected to an invalid URL.`);
            }
            continue;
        }

        if (!response.ok) {
            await response.body?.cancel();
            throw new SitemapError(`${current.toString()} returned HTTP ${response.status}.`);
        }

        return decodeBody(await readLimited(response, MAX_DOWNLOAD_BYTES));
    }

    throw new SitemapError(`${sitemapUrl} redirected too many times.`);
}

function decodeXmlText(value: string) {
    const cdata = /^<!\[CDATA\[([\s\S]*?)\]\]>$/.exec(value.trim());
    if (cdata) return cdata[1].trim();

    return value
        .trim()
        .replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (match, entity: string) => {
            const lower = entity.toLowerCase();
            if (lower.startsWith("#x"))
                return safeFromCodePoint(Number.parseInt(lower.slice(2), 16), match);
            if (lower.startsWith("#"))
                return safeFromCodePoint(Number.parseInt(lower.slice(1), 10), match);
            return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[lower] ?? match;
        });
}

function safeFromCodePoint(codePoint: number, fallback: string) {
    try {
        return String.fromCodePoint(codePoint);
    } catch {
        return fallback;
    }
}

export type ParsedSitemap =
    | { kind: "urlset"; locations: string[] }
    | { kind: "index"; locations: string[] };

/**
 * Parses a sitemap (urlset), sitemap index, or plain-text sitemap. Only the
 * unprefixed <loc> element is read, so image:loc, video:content_loc and
 * xhtml:link alternates inside a <url> entry are ignored.
 */
export function parseSitemap(body: string): ParsedSitemap {
    const text = body.replace(/^\uFEFF/, "").trim();
    const locations = (pattern: RegExp) =>
        [...text.matchAll(pattern)].map((match) => decodeXmlText(match[1])).filter(Boolean);

    if (/<sitemapindex[\s>]/i.test(text)) {
        return {
            kind: "index",
            locations: locations(
                /<sitemap\b[^>]*>[\s\S]*?<loc>([\s\S]*?)<\/loc>[\s\S]*?<\/sitemap>/gi,
            ),
        };
    }
    if (/<urlset[\s>]/i.test(text)) {
        return {
            kind: "urlset",
            locations: locations(/<url\b[^>]*>[\s\S]*?<loc>([\s\S]*?)<\/loc>[\s\S]*?<\/url>/gi),
        };
    }

    // sitemaps.org also allows a plain-text file with one URL per line.
    if (!text.startsWith("<")) {
        const lines = text
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean);
        if (lines.length && lines.every(isValidHttpUrl)) {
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
    if (!isValidHttpUrl(sitemapUrl)) {
        throw new SitemapError("Enter a valid sitemap URL including http:// or https://.");
    }

    const resolved: Required<SitemapFetchOptions> = {
        resolveHost: options.resolveHost ?? defaultResolveHost,
        fetch: options.fetch ?? fetch,
    };

    const seen = new Set<string>();
    const urls: string[] = [];
    let truncated = false;

    const collect = (locations: string[]) => {
        for (const location of locations) {
            if (!isValidHttpUrl(location)) continue;
            const key = withoutTrailingSlash(location.split("#")[0]);
            if (seen.has(key)) continue;
            if (urls.length >= MAX_SITEMAP_URLS) {
                truncated = true;
                return;
            }
            seen.add(key);
            urls.push(location.split("#")[0]);
        }
    };

    const root = parseSitemap(await downloadSitemap(sitemapUrl, resolved));
    if (root.kind === "urlset") {
        collect(root.locations);
        return { urls, truncated, failedSitemaps: [], skippedSitemaps: false };
    }

    const children = [...new Set(root.locations.filter(isValidHttpUrl))];
    const failedSitemaps: string[] = [];
    let fetched = 0;

    for (const child of children) {
        if (urls.length >= MAX_SITEMAP_URLS) {
            truncated = true;
            break;
        }
        if (fetched >= MAX_CHILD_SITEMAPS) break;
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

    const skippedSitemaps = fetched < children.length && !truncated;

    if (!urls.length && failedSitemaps.length) {
        throw new SitemapError(
            `None of the sitemaps listed in the index could be read (${failedSitemaps.length} failed).`,
        );
    }

    return { urls, truncated, failedSitemaps, skippedSitemaps };
}
