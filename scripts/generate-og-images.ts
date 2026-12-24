#!/usr/bin/env bun
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUTPUT_DIR = path.join(ROOT, "static/images/og");

type ShowcasePage = {
    slug: string;
    layout: "showcase";
    routeLabel: string;
    stepNumeral?: string;
    headline: string;
    description: string;
    chips: { label: string; tone?: "yellow" | "green" | "red" | "plate" }[];
    windowTitle: string;
    windowBadge: string;
    screenshotFile: string;
    objectPosition?: string;
};

type SheetPage = {
    slug: string;
    layout: "sheet";
    routeLabel: string;
    badge: string;
    badgeTone?: "yellow" | "green" | "plate";
    headline: string;
    description: string;
    chips: { label: string; tone?: "yellow" | "green" | "red" | "plate" }[];
    footerNote: string;
};

type OgPage = ShowcasePage | SheetPage;

const PAGES: OgPage[] = [
    {
        slug: "home",
        layout: "showcase",
        routeLabel: "redirectswizard.com",
        stepNumeral: "01",
        headline: "Verify every redirect before launch day.",
        description:
            "Bulk-check legacy URLs against staging, inspect HTTP 301/404 chains, and export clean server rules.",
        chips: [
            { label: "HTTP 301 VERIFIED", tone: "green" },
            { label: "6 FORMATS + CLI", tone: "yellow" },
            { label: "FREE TOOL", tone: "plate" },
        ],
        windowTitle: "/batch/1 · CHAIN INSPECTOR",
        windowBadge: "LIVE UI",
        screenshotFile: "static/images/screenshots/batch-chains.png",
    },
    {
        slug: "features",
        layout: "showcase",
        routeLabel: "redirectswizard.com/features",
        stepNumeral: "02",
        headline: "Every redirect tool in one manual.",
        description:
            "Bulk chain inspection, Playwright site thumbnails, base URL switching, 6-stack exports, and a full CLI.",
        chips: [
            { label: "APACHE · NGINX · CADDY", tone: "yellow" },
            { label: "NETLIFY · NEXT · ASTRO", tone: "plate" },
        ],
        windowTitle: "VIEW REDIRECTS · 6 FORMATS",
        windowBadge: "COPY-READY",
        screenshotFile: "static/images/screenshots/export-rules.png",
        objectPosition: "center center",
    },
    {
        slug: "contact",
        layout: "sheet",
        routeLabel: "redirectswizard.com/contact",
        badge: "DIRECT SUPPORT",
        badgeTone: "yellow",
        headline: "Get in touch",
        description:
            "Questions about checking redirects, migrating a client site, or wiring up the CLI? Send us a note.",
        chips: [
            { label: "hello@redirectswizard.com", tone: "plate" },
            { label: "MIGRATION HELP", tone: "green" },
        ],
        footerNote: "HTTP 301 VERIFIED · ZERO 404S",
    },
    {
        slug: "privacy",
        layout: "sheet",
        routeLabel: "redirectswizard.com/privacy",
        badge: "LEGAL · PRIVACY",
        badgeTone: "yellow",
        headline: "Privacy Policy",
        description:
            "How Redirects Wizard collects, uses, and protects your account, batch URLs, and captured screenshots.",
        chips: [
            { label: "NO DATA SALES", tone: "green" },
            { label: "DELETE ANYTIME", tone: "plate" },
        ],
        footerNote: "REDIRECTS WIZARD · LEGAL",
    },
    {
        slug: "terms",
        layout: "sheet",
        routeLabel: "redirectswizard.com/terms",
        badge: "LEGAL · TERMS",
        badgeTone: "yellow",
        headline: "Terms of Service",
        description:
            "The terms that govern your use of Redirects Wizard, your migration batches, and generated redirect rules.",
        chips: [
            { label: "YOU OWN YOUR DATA", tone: "green" },
            { label: "FREE TO USE", tone: "plate" },
        ],
        footerNote: "REDIRECTS WIZARD · LEGAL",
    },
    {
        slug: "login",
        layout: "sheet",
        routeLabel: "redirectswizard.com/login",
        badge: "SIGN IN",
        badgeTone: "plate",
        headline: "Pick up your redirect batches.",
        description:
            "Sign in to inspect open 404s, recheck staging URLs, and export verified 301 rules before launch.",
        chips: [
            { label: "BATCH DASHBOARD", tone: "yellow" },
            { label: "LIVE RECHECKS", tone: "green" },
        ],
        footerNote: "HTTP 301 VERIFIED · ZERO 404S",
    },
    {
        slug: "register",
        layout: "sheet",
        routeLabel: "redirectswizard.com/register",
        badge: "FREE ACCOUNT",
        badgeTone: "green",
        headline: "Start checking redirects free.",
        description:
            "Create a free account to verify legacy URLs against staging and export clean rules for 6 server stacks.",
        chips: [
            { label: "NO CREDIT CARD", tone: "yellow" },
            { label: "6 FORMATS + CLI", tone: "plate" },
            { label: "ZERO 404S", tone: "green" },
        ],
        footerNote: "HTTP 301 VERIFIED · ZERO 404S",
    },
];

function escapeHtml(value: string): string {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}

async function readDataUri(relativePath: string, mime: string): Promise<string> {
    const buf = await readFile(path.join(ROOT, relativePath));
    return `data:${mime};base64,${buf.toString("base64")}`;
}

function chipClass(tone: "yellow" | "green" | "red" | "plate" = "plate"): string {
    switch (tone) {
        case "yellow":
            return "chip chip-yellow";
        case "green":
            return "chip chip-green";
        case "red":
            return "chip chip-red";
        default:
            return "chip chip-plate";
    }
}

function renderBaseStyles(notoFontUri: string, monoFontUri: string): string {
    return `
        @font-face {
            font-family: "Noto Sans";
            font-style: normal;
            font-weight: 100 900;
            src: url("${notoFontUri}") format("woff2");
        }
        @font-face {
            font-family: "JetBrains Mono";
            font-style: normal;
            font-weight: 100 800;
            src: url("${monoFontUri}") format("woff2");
        }
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        html, body {
            width: 1200px;
            height: 630px;
            overflow: hidden;
            font-family: "Noto Sans", system-ui, sans-serif;
            color: #0b0c0e;
            background-color: #b8e7f8;
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'%3E%3Cpath d='M64 0H0V64' fill='none' stroke='%230b0c0e' stroke-opacity='0.1' stroke-width='1' stroke-dasharray='4 4'/%3E%3Ccircle cx='32' cy='32' r='1.3' fill='%230b0c0e' fill-opacity='0.14'/%3E%3C/svg%3E");
            background-size: 64px 64px;
            -webkit-font-smoothing: antialiased;
        }
        .mono {
            font-family: "JetBrains Mono", ui-monospace, monospace;
            font-variant-numeric: tabular-nums;
        }
        .brand {
            display: inline-flex;
            align-items: center;
            gap: 14px;
        }
        .brand-icon {
            width: 52px;
            height: 52px;
            border-radius: 12px;
            border: 2.5px solid #0b0c0e;
            background: #ffffff;
            box-shadow: 0 3px 0 #0b0c0e;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        .brand-icon img {
            width: 34px;
            height: 34px;
            display: block;
        }
        .brand-name {
            font-size: 26px;
            font-weight: 800;
            letter-spacing: -0.025em;
            color: #0b0c0e;
        }
        .chips {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
        }
        .chip {
            display: inline-flex;
            align-items: center;
            border: 2px solid #0b0c0e;
            border-radius: 8px;
            padding: 6px 12px;
            font-family: "JetBrains Mono", ui-monospace, monospace;
            font-size: 14px;
            font-weight: 700;
            letter-spacing: 0.02em;
            box-shadow: 0 2px 0 #0b0c0e;
        }
        .chip-plate {
            background: #ffffff;
            color: #0b0c0e;
        }
        .chip-yellow {
            background: #ffcd00;
            color: #0b0c0e;
        }
        .chip-green {
            background: #dcfce7;
            color: #065f46;
        }
        .chip-red {
            background: #d4322d;
            color: #ffffff;
        }
        .dots {
            display: flex;
            align-items: center;
            gap: 7px;
        }
        .dot {
            width: 12px;
            height: 12px;
            border-radius: 999px;
            border: 2px solid #0b0c0e;
        }
        .dot-red { background: #d4322d; }
        .dot-yellow { background: #ffcd00; }
        .dot-green { background: #0d7c5f; }
    `;
}

function renderShowcaseHtml(
    page: ShowcasePage,
    assets: {
        notoFontUri: string;
        monoFontUri: string;
        logoUri: string;
        screenshotUri: string;
    },
): string {
    const chipsHtml = page.chips
        .map((c) => `<span class="${chipClass(c.tone)}">${escapeHtml(c.label)}</span>`)
        .join("");

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
${renderBaseStyles(assets.notoFontUri, assets.monoFontUri)}
.canvas {
    width: 1200px;
    height: 630px;
    padding: 40px 44px;
    display: grid;
    grid-template-columns: 1.05fr 0.95fr;
    gap: 36px;
    align-items: stretch;
}
.left {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-width: 0;
}
.top-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
}
.step-numeral {
    font-size: 64px;
    font-weight: 900;
    line-height: 0.85;
    letter-spacing: -0.04em;
    color: #0b0c0e;
}
.hero-card {
    background: #daf2f7;
    border: 2.5px solid #0b0c0e;
    border-radius: 16px;
    padding: 28px 30px;
    box-shadow: 0 5px 0 #0b0c0e;
}
.headline {
    font-size: 46px;
    font-weight: 800;
    line-height: 1.06;
    letter-spacing: -0.03em;
    color: #0b0c0e;
}
.description {
    margin-top: 16px;
    font-size: 20px;
    font-weight: 500;
    line-height: 1.48;
    color: #243138;
}
.bottom-bar {
    display: flex;
    flex-direction: column;
    gap: 14px;
}
.route-pill {
    font-size: 15px;
    font-weight: 700;
    color: #243138;
}
.right {
    display: flex;
    align-items: center;
    min-width: 0;
}
.window {
    width: 100%;
    height: 100%;
    border: 2.5px solid #0b0c0e;
    border-radius: 16px;
    background: #ffffff;
    box-shadow: 0 6px 0 #0b0c0e;
    overflow: hidden;
    display: flex;
    flex-direction: column;
}
.window-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 12px 16px;
    background: #f2f2f1;
    border-bottom: 2.5px solid #0b0c0e;
    flex-shrink: 0;
}
.window-title {
    font-size: 13px;
    font-weight: 700;
    color: #0b0c0e;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.window-badge {
    border: 2px solid #0b0c0e;
    border-radius: 6px;
    padding: 3px 8px;
    background: #ffcd00;
    font-size: 12px;
    font-weight: 700;
    color: #0b0c0e;
    flex-shrink: 0;
}
.window-body {
    flex: 1;
    overflow: hidden;
    background: #ffffff;
}
.window-body img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: ${page.objectPosition ?? "left top"};
    display: block;
}
</style>
</head>
<body>
<div class="canvas">
    <div class="left">
        <div class="top-row">
            <div class="brand">
                <div class="brand-icon"><img src="${assets.logoUri}" alt="" /></div>
                <span class="brand-name">Redirects Wizard</span>
            </div>
            ${page.stepNumeral ? `<div class="step-numeral">${escapeHtml(page.stepNumeral)}</div>` : ""}
        </div>

        <div class="hero-card">
            <h1 class="headline">${escapeHtml(page.headline)}</h1>
            <p class="description">${escapeHtml(page.description)}</p>
        </div>

        <div class="bottom-bar">
            <div class="chips">${chipsHtml}</div>
            <div class="route-pill mono">${escapeHtml(page.routeLabel)}</div>
        </div>
    </div>

    <div class="right">
        <div class="window">
            <div class="window-bar">
                <div class="dots">
                    <span class="dot dot-red"></span>
                    <span class="dot dot-yellow"></span>
                    <span class="dot dot-green"></span>
                </div>
                <span class="window-title mono">${escapeHtml(page.windowTitle)}</span>
                <span class="window-badge mono">${escapeHtml(page.windowBadge)}</span>
            </div>
            <div class="window-body">
                <img src="${assets.screenshotUri}" alt="" />
            </div>
        </div>
    </div>
</div>
</body>
</html>`;
}

function renderSheetHtml(
    page: SheetPage,
    assets: {
        notoFontUri: string;
        monoFontUri: string;
        logoUri: string;
    },
): string {
    const chipsHtml = page.chips
        .map((c) => `<span class="${chipClass(c.tone)}">${escapeHtml(c.label)}</span>`)
        .join("");

    const badgeBg =
        page.badgeTone === "green"
            ? "#dcfce7"
            : page.badgeTone === "yellow"
              ? "#ffcd00"
              : "#ffffff";
    const badgeColor = page.badgeTone === "green" ? "#065f46" : "#0b0c0e";

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
${renderBaseStyles(assets.notoFontUri, assets.monoFontUri)}
.canvas {
    width: 1200px;
    height: 630px;
    padding: 48px 56px;
    display: flex;
    align-items: stretch;
}
.sheet {
    width: 100%;
    height: 100%;
    border: 2.5px solid #0b0c0e;
    border-radius: 18px;
    background: #ffffff;
    box-shadow: 0 7px 0 #0b0c0e;
    overflow: hidden;
    display: flex;
    flex-direction: column;
}
.sheet-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 24px;
    background: #f2f2f1;
    border-bottom: 2.5px solid #0b0c0e;
}
.sheet-route {
    font-size: 16px;
    font-weight: 700;
    color: #243138;
}
.sheet-badge {
    border: 2px solid #0b0c0e;
    border-radius: 7px;
    padding: 5px 12px;
    background: ${badgeBg};
    color: ${badgeColor};
    font-size: 14px;
    font-weight: 700;
}
.sheet-body {
    flex: 1;
    padding: 40px 48px 34px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
}
.headline {
    font-size: 56px;
    font-weight: 800;
    line-height: 1.06;
    letter-spacing: -0.03em;
    color: #0b0c0e;
    max-width: 920px;
}
.description {
    margin-top: 18px;
    font-size: 24px;
    font-weight: 500;
    line-height: 1.48;
    color: #243138;
    max-width: 860px;
}
.sheet-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    padding-top: 22px;
    border-top: 2px solid #0b0c0e;
}
.footer-note {
    font-size: 14px;
    font-weight: 700;
    color: #243138;
    white-space: nowrap;
}
</style>
</head>
<body>
<div class="canvas">
    <div class="sheet">
        <div class="sheet-bar">
            <div class="dots">
                <span class="dot dot-red"></span>
                <span class="dot dot-yellow"></span>
                <span class="dot dot-green"></span>
            </div>
            <span class="sheet-route mono">${escapeHtml(page.routeLabel)}</span>
            <span class="sheet-badge mono">${escapeHtml(page.badge)}</span>
        </div>

        <div class="sheet-body">
            <div class="brand">
                <div class="brand-icon"><img src="${assets.logoUri}" alt="" /></div>
                <span class="brand-name">Redirects Wizard</span>
            </div>

            <div>
                <h1 class="headline">${escapeHtml(page.headline)}</h1>
                <p class="description">${escapeHtml(page.description)}</p>
            </div>

            <div class="sheet-footer">
                <div class="chips">${chipsHtml}</div>
                <div class="footer-note mono">${escapeHtml(page.footerNote)}</div>
            </div>
        </div>
    </div>
</div>
</body>
</html>`;
}

async function main() {
    await mkdir(OUTPUT_DIR, { recursive: true });

    const [notoFontUri, monoFontUri, logoUri] = await Promise.all([
        readDataUri("static/fonts/noto-sans-latin.woff2", "font/woff2"),
        readDataUri("static/fonts/jetbrains-mono-latin.woff2", "font/woff2"),
        readDataUri("static/favicon.svg", "image/svg+xml"),
    ]);

    const browser = await chromium.launch({
        headless: true,
        ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    });

    try {
        const context = await browser.newContext({
            viewport: { width: 1200, height: 630 },
            deviceScaleFactor: 1,
        });
        const browserPage = await context.newPage();

        for (const page of PAGES) {
            let html: string;
            if (page.layout === "showcase") {
                const screenshotUri = await readDataUri(page.screenshotFile, "image/png");
                html = renderShowcaseHtml(page, {
                    notoFontUri,
                    monoFontUri,
                    logoUri,
                    screenshotUri,
                });
            } else {
                html = renderSheetHtml(page, {
                    notoFontUri,
                    monoFontUri,
                    logoUri,
                });
            }

            await browserPage.setContent(html, { waitUntil: "load" });
            await browserPage.evaluate(() => document.fonts.ready);

            const outputPath = path.join(OUTPUT_DIR, `${page.slug}.png`);
            await browserPage.screenshot({
                path: outputPath,
                type: "png",
            });
            console.log(`Generated ${path.relative(ROOT, outputPath)}`);
        }

        // Generate 180x180 opaque apple-touch-icon.png
        await browserPage.setViewportSize({ width: 180, height: 180 });
        await browserPage.setContent(
            `<!doctype html>
<html>
<body style="margin:0;width:180px;height:180px;background:#ffffff;display:flex;align-items:center;justify-content:center;">
    <img src="${logoUri}" width="128" height="128" style="display:block;" alt="" />
</body>
</html>`,
            { waitUntil: "load" },
        );
        const touchIconPath = path.join(ROOT, "static/apple-touch-icon.png");
        await browserPage.screenshot({
            path: touchIconPath,
            type: "png",
        });
        console.log(`Generated ${path.relative(ROOT, touchIconPath)}`);
    } finally {
        await browser.close();
    }
}

await main();
