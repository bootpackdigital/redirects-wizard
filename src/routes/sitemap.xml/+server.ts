import { SITE_URL } from "#lib/seo.js";
import type { RequestHandler } from "./$types";

const PUBLIC_ROUTES = ["/", "/features", "/contact", "/register", "/privacy", "/terms"] as const;

export const GET: RequestHandler = () => {
    const urls = PUBLIC_ROUTES.map(
        (path) => `    <url>
        <loc>${new URL(path, SITE_URL).href}</loc>
    </url>`,
    ).join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

    return new Response(xml, {
        headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
        },
    });
};
