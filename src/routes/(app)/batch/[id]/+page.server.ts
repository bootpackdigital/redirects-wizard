import {
    checkUrl,
    getBaseRedirectUrl,
    getBaseUrl,
    isValidHttpUrl,
    normalizeUrlInput,
    withoutTrailingSlash,
} from "#lib/server/redirects.js";
import { mapWithConcurrency } from "#lib/server/concurrency.js";
import { db } from "#lib/server/db.js";
import { captureScreenshot } from "#lib/server/screenshots.js";
import { batches, urls } from "#lib/server/schema.js";
import { MAX_SITEMAP_URLS, SitemapError, fetchSitemapUrls } from "#lib/server/sitemap.js";
import { error, fail, redirect } from "@sveltejs/kit";
import { and, asc, eq, isNull } from "drizzle-orm";

type Batch = typeof batches.$inferSelect;

/** How many new URLs are checked against the base URL at once. */
const CHECK_CONCURRENCY = 6;

async function getOwnedBatch(batchId: number, userId: string) {
    const batch = await db.query.batches.findFirst({
        where: and(eq(batches.id, batchId), eq(batches.userId, userId), isNull(batches.deletedAt)),
    });

    if (!batch) {
        throw error(404, "Batch not found");
    }

    return batch;
}

/**
 * Adds `candidates` to the batch, skipping any already in it (ignoring a
 * trailing slash), then checks each new URL against the batch's base URL.
 * Returns how many URLs were added.
 */
async function addUrlsToBatch(batch: Batch, candidates: string[]) {
    const existing = await db
        .select({ url: urls.url })
        .from(urls)
        .where(and(eq(urls.batchId, batch.id), isNull(urls.deletedAt)));
    const seen = new Set(existing.map((row) => withoutTrailingSlash(row.url)));

    const fresh: string[] = [];
    for (const candidate of candidates) {
        const key = withoutTrailingSlash(candidate);
        if (seen.has(key)) continue;
        seen.add(key);
        fresh.push(candidate);
    }

    if (!fresh.length) return 0;

    const created = await db
        .insert(urls)
        .values(fresh.map((url) => ({ batchId: batch.id, url })))
        .returning();

    await mapWithConcurrency(created, CHECK_CONCURRENCY, async (row) => {
        const response = isValidHttpUrl(batch.baseUrl)
            ? await checkUrl(getBaseUrl(batch, row))
            : null;

        await db
            .update(urls)
            .set({
                addressed: response?.status_code === 200,
                httpResponse: response,
                updatedAt: new Date(),
            })
            .where(eq(urls.id, row.id));
    });

    return created.length;
}

function pluralUrls(count: number) {
    return `${count} URL${count === 1 ? "" : "s"}`;
}

export async function load({ locals, params }) {
    if (!locals.user) {
        throw redirect(303, "/login");
    }

    const batchId = Number(params.id);
    const batch = await getOwnedBatch(batchId, locals.user.id);
    const batchUrls = await db.query.urls.findMany({
        where: and(eq(urls.batchId, batch.id), isNull(urls.deletedAt)),
        orderBy: [asc(urls.addressed), asc(urls.url)],
    });

    return {
        batch,
        urls: batchUrls.map((url) => {
            const hasBaseUrl = !!batch.baseUrl && isValidHttpUrl(batch.baseUrl);
            return {
                ...url,
                baseUrl: hasBaseUrl ? getBaseUrl(batch, url) : "",
                baseRedirectUrl: hasBaseUrl ? getBaseRedirectUrl(batch, url) : "",
            };
        }),
    };
}

export const actions = {
    updateBaseUrl: async ({ locals, params, request }) => {
        if (!locals.user) return fail(401, { message: "You must be signed in." });

        const formData = await request.formData();
        const baseUrl = String(formData.get("baseUrl") ?? "").trim();

        if (!isValidHttpUrl(baseUrl)) {
            return fail(400, {
                message: "Enter a valid base URL including http:// or https://.",
            });
        }

        const batch = await getOwnedBatch(Number(params.id), locals.user.id);
        await db
            .update(batches)
            .set({ baseUrl, updatedAt: new Date() })
            .where(eq(batches.id, batch.id));

        try {
            await captureScreenshot(batch.id, baseUrl);
        } catch (error) {
            console.error("[screenshot] capture failed on updateBaseUrl", error);
            return {
                success: "Base URL updated. Screenshot could not be generated.",
            };
        }

        return { success: "Base URL updated." };
    },

    addUrls: async ({ locals, params, request }) => {
        if (!locals.user) return fail(401, { message: "You must be signed in." });

        const batch = await getOwnedBatch(Number(params.id), locals.user.id);
        const formData = await request.formData();
        const input = String(formData.get("urls") ?? "");
        const candidates = [
            ...new Set(input.split("\n").map(normalizeUrlInput).filter(Boolean)),
        ].filter(isValidHttpUrl);

        if (!candidates.length) {
            return fail(400, { message: "Add at least one valid URL." });
        }

        const added = await addUrlsToBatch(batch, candidates);

        return { success: `${pluralUrls(added)} added.` };
    },

    importSitemap: async ({ locals, params, request }) => {
        if (!locals.user) return fail(401, { message: "You must be signed in." });

        const batch = await getOwnedBatch(Number(params.id), locals.user.id);
        const formData = await request.formData();
        const sitemapUrl = normalizeUrlInput(String(formData.get("sitemapUrl") ?? ""));

        if (!sitemapUrl || !isValidHttpUrl(sitemapUrl)) {
            return fail(400, {
                sitemapUrl,
                message: "Enter a valid sitemap URL including http:// or https://.",
            });
        }

        let result: Awaited<ReturnType<typeof fetchSitemapUrls>>;
        try {
            result = await fetchSitemapUrls(sitemapUrl);
        } catch (error) {
            if (error instanceof SitemapError) {
                return fail(400, { sitemapUrl, message: error.message });
            }
            console.error("[sitemap] import failed", error);
            return fail(500, { sitemapUrl, message: "Could not import the sitemap." });
        }

        if (!result.urls.length) {
            return fail(400, { sitemapUrl, message: "No page URLs were found in that sitemap." });
        }

        const added = await addUrlsToBatch(batch, result.urls);
        const skipped = result.urls.length - added;
        const notes = [
            `${pluralUrls(added)} added from the sitemap.`,
            skipped ? `${pluralUrls(skipped)} already in this batch.` : "",
            result.truncated
                ? `The sitemap lists more than ${MAX_SITEMAP_URLS} pages; only the first ${MAX_SITEMAP_URLS} were imported.`
                : "",
            result.skippedSitemaps
                ? "Some child sitemaps were not fetched because the index lists too many."
                : "",
            result.failedSitemaps.length
                ? `${result.failedSitemaps.length} child sitemap${result.failedSitemaps.length === 1 ? "" : "s"} could not be read.`
                : "",
        ];

        return { success: notes.filter(Boolean).join(" ") };
    },

    archive: async ({ locals, params }) => {
        if (!locals.user) return fail(401, { message: "You must be signed in." });

        const batch = await getOwnedBatch(Number(params.id), locals.user.id);
        await db
            .update(batches)
            .set({ deletedAt: new Date(), updatedAt: new Date() })
            .where(eq(batches.id, batch.id));

        throw redirect(303, "/dashboard");
    },
};
