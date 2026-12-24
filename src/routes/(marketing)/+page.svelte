<script lang="ts">
    import SeoMeta from "#lib/components/SeoMeta.svelte";
    import { SITE_URL } from "#lib/seo.js";
    import {
        ArrowRight,
        Check,
        Copy,
        FileCode2,
        Globe,
        Layers,
        Server,
        Terminal,
        Zap,
    } from "lucide-svelte";

    let { data } = $props();

    const primaryCta = $derived(
        data.user
            ? { href: "/dashboard", label: "Go to dashboard" }
            : { href: "/register", label: "Check redirects free" },
    );

    type FormatId =
        | "apache"
        | "nginx"
        | "caddy"
        | "netlify"
        | "nextjs"
        | "astro"
        | "cli";

    const formats: {
        id: FormatId;
        label: string;
        file: string;
        icon: typeof Server;
        badgeColor: string;
        snippet: string;
    }[] = [
        {
            id: "nginx",
            label: "nginx",
            file: "redirects.conf",
            icon: Server,
            badgeColor: "#0d7c5f",
            snippet: `location = /gear/winter-jackets {\n    return 301 /shop/outerwear;\n}`,
        },
        {
            id: "apache",
            label: "Apache",
            file: ".htaccess",
            icon: FileCode2,
            badgeColor: "#d4322d",
            snippet: `Redirect 301 /gear/winter-jackets /shop/outerwear\nRedirect 301 /blog/2023/packing-checklist /journal/backcountry-packing-list`,
        },
        {
            id: "caddy",
            label: "Caddy",
            file: "Caddyfile",
            icon: Globe,
            badgeColor: "#1269b5",
            snippet: `redir /gear/winter-jackets /shop/outerwear 301\nredir /blog/2023/packing-checklist /journal/backcountry-packing-list 301`,
        },
        {
            id: "netlify",
            label: "Netlify",
            file: "_redirects",
            icon: Layers,
            badgeColor: "#0f766e",
            snippet: `/gear/winter-jackets  /shop/outerwear  301\n/blog/2023/packing-checklist  /journal/backcountry-packing-list  301`,
        },
        {
            id: "nextjs",
            label: "Next.js",
            file: "next.config.ts",
            icon: Zap,
            badgeColor: "#0b0c0e",
            snippet: `{\n  source: "/gear/winter-jackets",\n  destination: "/shop/outerwear",\n  permanent: true\n}`,
        },
        {
            id: "astro",
            label: "Astro",
            file: "astro.config.mjs",
            icon: FileCode2,
            badgeColor: "#b45309",
            snippet: `redirects: {\n  "/gear/winter-jackets": "/shop/outerwear",\n  "/blog/2023/packing-checklist": "/journal/backcountry-packing-list"\n}`,
        },
        {
            id: "cli",
            label: "CLI",
            file: "scripts/redirects.ts",
            icon: Terminal,
            badgeColor: "#0b0c0e",
            snippet: `./scripts/redirects.ts batch redirects 12 --format nginx\n./scripts/redirects.ts batch check 12 --filter unresolved`,
        },
    ];

    let selectedFormatId = $state<FormatId>("nginx");
    let copiedRule = $state(false);
    let copiedCli = $state(false);

    const activeFormat = $derived(
        formats.find((f) => f.id === selectedFormatId) ?? formats[0],
    );

    const cliPass = `./scripts/redirects.ts batch create https://staging.northwindoutdoor.com
cat old-urls.txt | ./scripts/redirects.ts urls add 12
./scripts/redirects.ts batch 12 --filter untargeted
./scripts/redirects.ts url set-target 480 /shop/outerwear
./scripts/redirects.ts batch redirects 12 --format nginx
./scripts/redirects.ts batch check 12 --filter unresolved`;

    async function copyText(text: string, kind: "rule" | "cli") {
        try {
            await navigator.clipboard.writeText(text);
            if (kind === "rule") {
                copiedRule = true;
                setTimeout(() => (copiedRule = false), 1800);
            } else {
                copiedCli = true;
                setTimeout(() => (copiedCli = false), 1800);
            }
        } catch {
            // Clipboard unavailable in non-secure contexts
        }
    }
</script>

<SeoMeta
    title="Redirects Wizard — Verify every redirect before launch day"
    description="Bulk-check legacy URLs against your staging site, inspect HTTP 301/404 chains, and export clean redirect rules for Apache, nginx, Caddy, Netlify, Next.js, or Astro — free via web app or CLI."
    ogImage="/images/og/home.png"
    ogImageAlt="Redirects Wizard — Verify every redirect before launch day with bulk HTTP 301/404 chain inspection and 6-stack rule export"
    jsonLd={{
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "Redirects Wizard",
        url: SITE_URL,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Web",
        description:
            "Bulk-check legacy URLs against your staging site, inspect HTTP 301/404 chains, and export clean redirect rules for Apache, nginx, Caddy, Netlify, Next.js, or Astro.",
        offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
        },
    }}
/>

<!-- SPREAD 01: FIRST VIEWPORT (matches approved Option 1 comp) -->
<section class="border-b-2 border-[#0b0c0e]">
    <div
        class="mx-auto max-w-[1280px] px-4 pt-5 pb-6 sm:px-6 lg:px-8 lg:pt-6 lg:pb-8"
    >
        <!-- Upper spread: 01 Numeral + Hero Box (left) | 1:1 Export Formats Inventory (right) -->
        <div
            class="grid items-start gap-6 lg:grid-cols-12 lg:gap-7"
        >
            <!-- Left 8 cols: Step 01 + Hero box -->
            <div class="min-w-0 lg:col-span-8">
                <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-5">
                    <div
                        class="brick-step-numeral shrink-0 text-5xl sm:pt-1 sm:text-[4.25rem]"
                        aria-hidden="true"
                    >
                        01
                    </div>

                    <div
                        class="brick-frame-tinted flex-1 p-5 sm:p-6"
                    >
                        <h1
                            class="text-[2.1rem]/tight font-extrabold tracking-[-0.025em] text-balance text-[#0b0c0e] sm:text-[2.75rem]/[1.05]"
                        >
                            Check every redirect before launch day
                        </h1>
                        <p
                            class="mt-3 max-w-[52ch] text-base/relaxed font-medium text-pretty text-[#243138]"
                        >
                            Verify every legacy URL against staging and export
                            clean redirect rules for your migration. Free via
                            web app or CLI.
                        </p>
                        <div class="mt-4 flex flex-wrap items-center gap-3">
                            <a
                                id="hero-primary-cta"
                                href={primaryCta.href}
                                class="brick-btn brick-btn-red px-5 py-2.5 text-sm sm:text-base"
                            >
                                {primaryCta.label}
                                <ArrowRight class="size-4" />
                            </a>
                            <a
                                href="#cli-spread"
                                class="brick-btn brick-btn-white px-5 py-2.5 text-sm sm:text-base"
                            >
                                Run via CLI
                            </a>
                        </div>
                    </div>
                </div>

                <!-- Lower-left/center: Real Batch Checker App Screenshot -->
                <div class="relative mt-5 sm:pl-[5.5rem]">
                    <div class="brick-window">
                        <div class="brick-window-bar">
                            <div class="flex items-center gap-1.5">
                                <span
                                    class="size-2.5 rounded-full border-[1.5px] border-[#0b0c0e] bg-[#e43c37]"
                                ></span>
                                <span
                                    class="size-2.5 rounded-full border-[1.5px] border-[#0b0c0e] bg-[#ffcd00]"
                                ></span>
                                <span
                                    class="size-2.5 rounded-full border-[1.5px] border-[#0b0c0e] bg-[#0d7c5f]"
                                ></span>
                            </div>
                            <span
                                class="font-mono-code truncate text-xs font-bold text-[#0b0c0e]"
                            >
                                BATCH CHECKER · staging.northwindoutdoor.com
                            </span>
                            <span class="brick-badge-1x bg-[#fff6cc]">LIVE UI</span>
                        </div>
                        <div class="lg:max-h-[340px] lg:overflow-hidden">
                            <img
                                src="/images/screenshots/batch-chains.png"
                                alt="Actual Redirects Wizard Batch Checker screen showing Open 404 URLs with editable Redirect to targets alongside Addressed 301 to 200 redirect chains"
                                class="block w-full bg-white lg:object-cover lg:object-top"
                                width="2880"
                                height="1800"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <!-- Right 4 cols: 1:1 Export Formats Inventory + Dashed Arrow + 1:1 Rule Call-out -->
            <div class="flex min-w-0 flex-col gap-5 lg:col-span-4">
                <div class="brick-frame p-4">
                    <div
                        class="flex items-center justify-between gap-2 border-b-2 border-[#0b0c0e] pb-2.5"
                    >
                        <h2
                            class="font-mono-code text-sm font-extrabold tracking-tight text-[#0b0c0e]"
                        >
                            1:1 EXPORT FORMATS
                        </h2>
                        <span
                            class="font-mono-code rounded-md border-[1.5px] border-[#0b0c0e] bg-[#f2f2f1] px-2 py-0.5 text-[11px] font-bold text-[#0b0c0e]"
                        >
                            7 SUPPORTED
                        </span>
                    </div>

                    <div class="mt-2.5 space-y-1.5" role="tablist" aria-label="Export formats">
                        {#each formats as fmt (fmt.id)}
                            {@const active = fmt.id === selectedFormatId}
                            <button
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onclick={() => (selectedFormatId = fmt.id)}
                                class="flex w-full items-center justify-between rounded-lg border-2 px-2.5 py-1.5 text-left text-sm font-bold transition-colors {active
                                    ? 'border-[#0b0c0e] bg-[#ffcd00] text-[#0b0c0e]'
                                    : 'border-[#0b0c0e]/30 bg-white text-[#0b0c0e] hover:border-[#0b0c0e] hover:bg-[#daf2f7]'}"
                            >
                                <span class="flex items-center gap-2">
                                    <span
                                        class="flex size-5 items-center justify-center rounded-md border-[1.5px] border-[#0b0c0e] text-white"
                                        style="background-color: {fmt.badgeColor}"
                                    >
                                        <fmt.icon class="size-3" />
                                    </span>
                                    <span>{fmt.label}</span>
                                </span>
                                <span class="brick-badge-1x">1x</span>
                            </button>
                        {/each}
                    </div>
                </div>

                <!-- 1:1 Rule Call-out connected visually to the Batch Checker -->
                <div class="relative lg:mt-4">
                    <!-- Crisp SVG dashed assembly arrow on desktop -->
                    <svg
                        aria-hidden="true"
                        class="pointer-events-none absolute -left-8 top-1/2 hidden h-12 w-9 -translate-y-1/2 lg:block"
                        viewBox="0 0 36 48"
                        fill="none"
                    >
                        <path
                            d="M2 36 H16 V14 H32"
                            stroke="#0b0c0e"
                            stroke-width="2.2"
                            stroke-dasharray="4 3"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        />
                        <path
                            d="M27 9 L33 14 L27 19"
                            stroke="#0b0c0e"
                            stroke-width="2.2"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        />
                    </svg>

                    <div class="brick-callout p-4">
                        <div class="flex items-center justify-between gap-2">
                            <span
                                class="font-mono-code text-xs font-extrabold tracking-tight text-[#0b0c0e] uppercase"
                            >
                                1:1 {activeFormat.label} RULE · {activeFormat.file}
                            </span>
                            <button
                                type="button"
                                onclick={() =>
                                    copyText(activeFormat.snippet, "rule")}
                                class="inline-flex items-center gap-1 rounded-md border-[1.5px] border-[#0b0c0e] bg-[#f2f2f1] px-2 py-1 font-mono-code text-[11px] font-bold text-[#0b0c0e] hover:bg-[#ffcd00]"
                            >
                                {#if copiedRule}
                                    <Check class="size-3" /> Copied
                                {:else}
                                    <Copy class="size-3" /> Copy
                                {/if}
                            </button>
                        </div>
                        <pre
                            class="font-mono-code mt-2.5 overflow-x-auto rounded-lg border-2 border-[#0b0c0e] bg-[#17191c] p-3 text-xs/relaxed text-[#f2f2f1]"><code>{activeFormat.snippet}</code></pre>
                    </div>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- SPREAD 02: BULK CHECK & LIVE THUMBNAILS (Real Dashboard Screenshot) -->
<section class="border-b-2 border-[#0b0c0e] bg-[#daf2f7]/80">
    <div class="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div class="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
            <div class="min-w-0 lg:col-span-5">
                <div class="flex items-baseline gap-4">
                    <span
                        class="brick-step-numeral text-5xl sm:text-6xl"
                        aria-hidden="true"
                    >
                        02
                    </span>
                    <h2
                        class="text-2xl font-extrabold tracking-tight text-balance text-[#0b0c0e] sm:text-3xl"
                    >
                        Bulk check &amp; live site thumbnails
                    </h2>
                </div>

                <p class="mt-4 text-base/relaxed font-medium text-[#243138]">
                    Keep every client migration in its own batch. Redirects
                    Wizard captures a Playwright thumbnail of each staging or
                    production base URL, tracks addressed versus pending URLs,
                    and lets you search or sort by what still needs work.
                </p>

                <dl class="mt-6 space-y-3">
                    <div class="brick-frame flex items-start gap-3 p-3.5">
                        <span class="brick-badge-1x mt-0.5 bg-[#ffcd00]">A</span>
                        <div>
                            <dt class="text-sm font-extrabold text-[#0b0c0e]">
                                Visual batch cards with automatic thumbnails
                            </dt>
                            <dd class="mt-0.5 text-sm text-[#243138]">
                                Confirm you are pointed at the right staging
                                build at a glance, or refresh any thumbnail on
                                demand.
                            </dd>
                        </div>
                    </div>

                    <div class="brick-frame flex items-start gap-3 p-3.5">
                        <span class="brick-badge-1x mt-0.5 bg-[#b8e7f8]">B</span>
                        <div>
                            <dt class="text-sm font-extrabold text-[#0b0c0e]">
                                Addressed vs. pending progress bars
                            </dt>
                            <dd class="mt-0.5 text-sm text-[#243138]">
                                Watch coverage climb to 100% before go-live — no
                                stale spreadsheets shared over Slack.
                            </dd>
                        </div>
                    </div>

                    <div class="brick-frame flex items-start gap-3 p-3.5">
                        <span class="brick-badge-1x mt-0.5 bg-[#f2f2f1]">C</span>
                        <div>
                            <dt class="text-sm font-extrabold text-[#0b0c0e]">
                                Instant search &amp; sort by remaining work
                            </dt>
                            <dd class="mt-0.5 text-sm text-[#243138]">
                                Jump straight to the client batch that still has
                                open 404s.
                            </dd>
                        </div>
                    </div>
                </dl>
            </div>

            <div class="min-w-0 lg:col-span-7">
                <div class="brick-window">
                    <div class="brick-window-bar">
                        <div class="flex items-center gap-1.5">
                            <span
                                class="size-2.5 rounded-full border-[1.5px] border-[#0b0c0e] bg-[#e43c37]"
                            ></span>
                            <span
                                class="size-2.5 rounded-full border-[1.5px] border-[#0b0c0e] bg-[#ffcd00]"
                            ></span>
                            <span
                                class="size-2.5 rounded-full border-[1.5px] border-[#0b0c0e] bg-[#0d7c5f]"
                            ></span>
                        </div>
                        <span class="font-mono-code text-xs font-bold text-[#0b0c0e]">
                            /dashboard · REDIRECT BATCHES
                        </span>
                        <span class="brick-badge-1x">1:1 CAPTURE</span>
                    </div>
                    <img
                        src="/images/screenshots/dashboard.png"
                        alt="Actual Redirects Wizard dashboard displaying three client migration batches with captured site thumbnails, addressed progress bars, and total pending redirect counts"
                        class="block w-full bg-white"
                        width="2880"
                        height="1800"
                        loading="lazy"
                    />
                </div>
            </div>
        </div>
    </div>
</section>

<!-- SPREAD 03: EXPORT RULES FOR 6 STACKS (Real Export Modal Screenshot) -->
<section class="border-b-2 border-[#0b0c0e]">
    <div class="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div class="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
            <div class="order-2 min-w-0 lg:order-1 lg:col-span-7">
                <div class="brick-window">
                    <div class="brick-window-bar">
                        <div class="flex items-center gap-1.5">
                            <span
                                class="size-2.5 rounded-full border-[1.5px] border-[#0b0c0e] bg-[#e43c37]"
                            ></span>
                            <span
                                class="size-2.5 rounded-full border-[1.5px] border-[#0b0c0e] bg-[#ffcd00]"
                            ></span>
                            <span
                                class="size-2.5 rounded-full border-[1.5px] border-[#0b0c0e] bg-[#0d7c5f]"
                            ></span>
                        </div>
                        <span class="font-mono-code text-xs font-bold text-[#0b0c0e]">
                            VIEW REDIRECTS · 6 SERVER FORMATS
                        </span>
                        <span class="brick-badge-1x bg-[#fff6cc]">COPY-READY</span>
                    </div>
                    <img
                        src="/images/screenshots/export-rules.png"
                        alt="Actual Redirects Wizard export modal showing tabs for Apache .htaccess, nginx, Caddyfile, Netlify _redirects, Next.js, and Astro with copy-ready nginx 301 rules"
                        class="block w-full bg-white"
                        width="2880"
                        height="1800"
                        loading="lazy"
                    />
                </div>
            </div>

            <div class="order-1 min-w-0 lg:order-2 lg:col-span-5">
                <div class="flex items-baseline gap-4">
                    <span
                        class="brick-step-numeral text-5xl sm:text-6xl"
                        aria-hidden="true"
                    >
                        03
                    </span>
                    <h2
                        class="text-2xl font-extrabold tracking-tight text-balance text-[#0b0c0e] sm:text-3xl"
                    >
                        Export verified rules for your stack
                    </h2>
                </div>

                <p class="mt-4 text-base/relaxed font-medium text-[#243138]">
                    Once you set redirect targets for every unresolved URL, open
                    <strong>View redirects</strong> to generate clean,
                    syntax-accurate rules for Apache (<code>.htaccess</code>),
                    nginx, Caddy, Netlify (<code>_redirects</code>), Next.js, or
                    Astro. Drop them straight into your repo, deploy, and click
                    <strong>Recheck unaddressed</strong> to confirm every 301
                    lands on a 200.
                </p>

                <div class="brick-frame mt-6 p-4">
                    <div
                        class="font-mono-code flex items-center justify-between border-b-2 border-[#0b0c0e] pb-2.5 text-xs font-extrabold text-[#0b0c0e]"
                    >
                        <span>SUPPORTED OUTPUT FILES</span>
                        <span>6 FORMATS</span>
                    </div>
                    <ul
                        class="font-mono-code mt-3 grid grid-cols-2 gap-2 text-xs font-bold text-[#0b0c0e]"
                    >
                        <li
                            class="rounded-md border-[1.5px] border-[#0b0c0e] bg-[#f2f2f1] px-2.5 py-1.5"
                        >
                            Apache · .htaccess
                        </li>
                        <li
                            class="rounded-md border-[1.5px] border-[#0b0c0e] bg-[#f2f2f1] px-2.5 py-1.5"
                        >
                            nginx · redirects.conf
                        </li>
                        <li
                            class="rounded-md border-[1.5px] border-[#0b0c0e] bg-[#f2f2f1] px-2.5 py-1.5"
                        >
                            Caddy · Caddyfile
                        </li>
                        <li
                            class="rounded-md border-[1.5px] border-[#0b0c0e] bg-[#f2f2f1] px-2.5 py-1.5"
                        >
                            Netlify · _redirects
                        </li>
                        <li
                            class="rounded-md border-[1.5px] border-[#0b0c0e] bg-[#f2f2f1] px-2.5 py-1.5"
                        >
                            Next.js · next.config
                        </li>
                        <li
                            class="rounded-md border-[1.5px] border-[#0b0c0e] bg-[#f2f2f1] px-2.5 py-1.5"
                        >
                            Astro · astro.config
                        </li>
                    </ul>
                </div>

                <div class="mt-6">
                    <a
                        href="/features"
                        class="brick-btn brick-btn-white px-5 py-2.5 text-sm"
                    >
                        Inspect all features
                        <ArrowRight class="size-4" />
                    </a>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- SPREAD 04: FIRST-CLASS CLI FOR SCRIPTING & AI AGENTS -->
<section id="cli-spread" class="border-b-2 border-[#0b0c0e] bg-[#daf2f7]/80">
    <div class="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div class="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
            <div class="min-w-0 lg:col-span-5">
                <div class="flex items-baseline gap-4">
                    <span
                        class="brick-step-numeral text-5xl sm:text-6xl"
                        aria-hidden="true"
                    >
                        04
                    </span>
                    <h2
                        class="text-2xl font-extrabold tracking-tight text-balance text-[#0b0c0e] sm:text-3xl"
                    >
                        Script migrations with the CLI
                    </h2>
                </div>

                <p class="mt-4 text-base/relaxed font-medium text-[#243138]">
                    Prefer the terminal — or wiring redirect QA into an AI agent
                    workflow? <code>scripts/redirects.ts</code> exposes the same
                    batch creation, stdin URL ingestion, filtering, rule export,
                    and live rechecking with <code>--json</code> output.
                </p>

                <ul class="mt-5 space-y-2.5 text-sm font-semibold text-[#0b0c0e]">
                    <li class="flex items-start gap-2.5">
                        <span class="brick-badge-1x mt-0.5 bg-[#ffcd00]">1x</span>
                        <span>Pipe URL exports straight from stdin</span>
                    </li>
                    <li class="flex items-start gap-2.5">
                        <span class="brick-badge-1x mt-0.5 bg-[#ffcd00]">1x</span>
                        <span
                            >Filter by <code class="font-mono-code">--filter unresolved</code> or
                            <code class="font-mono-code">untargeted</code></span
                        >
                    </li>
                    <li class="flex items-start gap-2.5">
                        <span class="brick-badge-1x mt-0.5 bg-[#ffcd00]">1x</span>
                        <span
                            >Machine-readable <code class="font-mono-code">--json</code> output
                            for CI &amp; agents</span
                        >
                    </li>
                </ul>
            </div>

            <div class="min-w-0 lg:col-span-7">
                <div class="brick-callout overflow-hidden">
                    <div
                        class="flex items-center justify-between border-b-2 border-[#0b0c0e] bg-[#f2f2f1] px-4 py-2.5"
                    >
                        <span
                            class="font-mono-code flex items-center gap-2 text-xs font-extrabold text-[#0b0c0e]"
                        >
                            <Terminal class="size-4" />
                            1:1 CLI MIGRATION PASS
                        </span>
                        <button
                            type="button"
                            onclick={() => copyText(cliPass, "cli")}
                            class="inline-flex items-center gap-1.5 rounded-md border-[1.5px] border-[#0b0c0e] bg-white px-2.5 py-1 font-mono-code text-xs font-bold text-[#0b0c0e] hover:bg-[#ffcd00]"
                        >
                            {#if copiedCli}
                                <Check class="size-3.5" /> Copied
                            {:else}
                                <Copy class="size-3.5" /> Copy commands
                            {/if}
                        </button>
                    </div>
                    <pre
                        class="font-mono-code overflow-x-auto bg-[#17191c] p-5 text-xs/7 text-[#f2f2f1] sm:text-sm/7"><code>{cliPass}</code></pre>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- FINAL SPREAD: LAUNCH CLEARANCE CTA -->
<section class="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
    <div
        class="brick-callout flex flex-col items-start justify-between gap-8 bg-white p-8 sm:p-10 lg:flex-row lg:items-center lg:p-12"
    >
        <div class="max-w-2xl">
            <h2
                class="text-3xl font-extrabold tracking-tight text-balance text-[#0b0c0e] sm:text-4xl"
            >
                Walk into launch day with every redirect verified
            </h2>
            <p class="mt-3 text-base/relaxed font-medium text-[#243138] sm:text-lg">
                Free for web agencies and developers. Spin up your first batch,
                check every legacy URL, and export clean rules in minutes.
            </p>
        </div>

        <div class="flex shrink-0 flex-wrap items-center gap-3">
            <a
                href={primaryCta.href}
                class="brick-btn brick-btn-red px-6 py-3.5 text-base"
            >
                {primaryCta.label}
                <ArrowRight class="size-4" />
            </a>
            <a
                href="/contact"
                class="brick-btn brick-btn-white px-5 py-3.5 text-base"
            >
                Questions? Contact us
            </a>
        </div>
    </div>
</section>
