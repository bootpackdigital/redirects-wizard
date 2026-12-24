<script lang="ts">
    import SeoMeta from "#lib/components/SeoMeta.svelte";
    import { ArrowRight, Check, Terminal } from "lucide-svelte";

    let { data } = $props();

    const primaryCta = $derived(
        data.user
            ? { href: "/dashboard", label: "Go to dashboard" }
            : { href: "/register", label: "Start checking redirects" },
    );

    const spreads = [
        {
            step: "01",
            title: "Bulk redirect checking & chain inspection",
            windowTitle: "BATCH INSPECTOR · /batch/1",
            badge: "HTTP 301 / 404",
            image: "/images/screenshots/batch-chains.png",
            alt: "Actual Redirects Wizard URL table showing Open 404 URLs with editable Redirect to targets alongside Addressed 301 to 200 redirect chains",
            body: "Paste your full list of legacy production URLs and Redirects Wizard follows each request against your dev, staging, or live base URL. Every row shows the final HTTP status code, the hop-by-hop redirect chain, and an inline target field for anything still returning 404.",
            points: [
                "Follow every hop to spot 301/302 chains and dead-end 404s",
                "Filter with Hide addressed or Hide pending while working down open URLs",
                "Recheck a single URL with Test or run Recheck unaddressed in one click",
            ],
        },
        {
            step: "02",
            title: "Copy-paste redirect rules for 6 stacks",
            windowTitle: "VIEW REDIRECTS · 6 FORMATS",
            badge: "COPY-READY",
            image: "/images/screenshots/export-rules.png",
            alt: "Actual Redirects Wizard export modal showing Apache .htaccess, nginx, Caddyfile, Netlify _redirects, Next.js, and Astro tabs with generated nginx 301 rules",
            body: "Open View redirects from any batch to export clean, production-ready rules generated directly from your mapped targets. Switch between Apache (.htaccess), nginx, Caddyfile, Netlify (_redirects), Next.js, and Astro without hand-editing syntax.",
            points: [
                "Six native server and framework formats out of the box",
                "Clean 301 permanent redirect syntax ready to paste into your config",
                "One-click Copy to clipboard with instant confirmation",
            ],
        },
        {
            step: "03",
            title: "Batch dashboard with live Playwright thumbnails",
            windowTitle: "/dashboard · REDIRECT BATCHES",
            badge: "LIVE THUMBNAILS",
            image: "/images/screenshots/dashboard.png",
            alt: "Actual Redirects Wizard dashboard displaying client migration batches with captured site thumbnails, addressed progress bars, and summary metrics",
            body: "Manage multiple client migrations side by side. Each batch automatically captures a live thumbnail of its target site with Playwright, displays addressed versus pending progress bars, and lets you search by URL or sort by remaining work.",
            points: [
                "Automatic site thumbnail capture per batch, plus manual refresh or upload",
                "At-a-glance totals for batches, completed migrations, and pending URLs",
                "Search by domain and sort by most recent, name, or needs work",
            ],
        },
        {
            step: "04",
            title: "Switch base URLs from dev to staging to live",
            windowTitle: "BASE URL · STAGING -> PROD",
            badge: "PRE & POST LAUNCH",
            image: "/images/screenshots/batch-checker.png",
            alt: "Actual Redirects Wizard batch header showing editable Base URL field, Update URL button, and Total, Addressed, and Open counters",
            body: "Start verifying redirects against a preview or staging URL before launch. On go-live day, update the batch's Base URL to the live production domain and recheck the entire list to confirm your server rules are active in production.",
            points: [
                "Point one batch at dev, staging, or production without re-entering URLs",
                "Recheck all URLs after DNS cutover for zero post-launch surprises",
                "Verify every target link directly in a new tab before deploying",
            ],
        },
    ];

    const cliCommands = [
        {
            cmd: "./scripts/redirects.ts batches",
            desc: "List batches with URL, unresolved, and untargeted counts",
        },
        {
            cmd: "./scripts/redirects.ts batch create <base-url>",
            desc: "Create a new migration batch for a dev, staging, or live URL",
        },
        {
            cmd: "cat old-urls.txt | ./scripts/redirects.ts urls add <id>",
            desc: "Bulk-import legacy production URLs straight from stdin",
        },
        {
            cmd: "./scripts/redirects.ts batch <id> --filter unresolved",
            desc: "List only URLs that still return 404 or need targets",
        },
        {
            cmd: "./scripts/redirects.ts batch redirects <id> --format nginx",
            desc: "Print generated rules for Apache, nginx, Caddy, Netlify, Next.js, or Astro",
        },
        {
            cmd: "./scripts/redirects.ts batch check <id> --json",
            desc: "Re-request URLs and emit machine-readable JSON for CI or AI agents",
        },
    ];
</script>

<SeoMeta
    title="Features — Redirects Wizard"
    description="See Redirects Wizard in action with real screenshots: bulk redirect checking, 6-stack rule export, Playwright site thumbnails, base URL switching, and a full CLI."
    ogImage="/images/og/features.png"
    ogImageAlt="Redirects Wizard features — bulk chain inspection, 6-stack redirect exports, Playwright site thumbnails, and CLI"
/>

<!-- Header Spread -->
<section class="border-b-2 border-[#0b0c0e]">
    <div class="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div
            class="brick-frame-tinted flex flex-col items-start justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:p-10"
        >
            <div class="max-w-2xl">
                <h1
                    class="text-3xl font-extrabold tracking-tight text-balance text-[#0b0c0e] sm:text-5xl/[1.06]"
                >
                    Every redirect tool in one manual
                </h1>
                <p
                    class="mt-4 text-base/relaxed font-medium text-[#243138] sm:text-lg"
                >
                    Real captures from the running app — from pasting legacy
                    URLs and inspecting HTTP chains to exporting clean server
                    rules and scripting migrations via the CLI.
                </p>
            </div>
            <div class="flex shrink-0 flex-wrap gap-3">
                <a
                    href={primaryCta.href}
                    class="brick-btn brick-btn-red px-5 py-3 text-sm sm:text-base"
                >
                    {primaryCta.label}
                    <ArrowRight class="size-4" />
                </a>
                <a
                    href="#cli-reference"
                    class="brick-btn brick-btn-white px-5 py-3 text-sm sm:text-base"
                >
                    CLI reference
                </a>
            </div>
        </div>
    </div>
</section>

<!-- Numbered Feature Spreads with Real Screenshots -->
{#each spreads as spread, i (spread.step)}
    <section
        class="border-b-2 border-[#0b0c0e] {i % 2 === 1 ? 'bg-[#daf2f7]/80' : ''}"
    >
        <div class="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div class="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
                <div
                    class="min-w-0 lg:col-span-5 {i % 2 === 1 ? 'lg:order-2' : ''}"
                >
                    <div class="flex items-baseline gap-4">
                        <span
                            class="brick-step-numeral text-5xl sm:text-6xl"
                            aria-hidden="true"
                        >
                            {spread.step}
                        </span>
                        <h2
                            class="text-2xl font-extrabold tracking-tight text-balance text-[#0b0c0e] sm:text-3xl"
                        >
                            {spread.title}
                        </h2>
                    </div>

                    <p class="mt-4 text-base/relaxed font-medium text-[#243138]">
                        {spread.body}
                    </p>

                    <ul class="mt-6 space-y-2.5">
                        {#each spread.points as point (point)}
                            <li
                                class="brick-frame flex items-start gap-3 p-3 text-sm font-semibold text-[#0b0c0e]"
                            >
                                <span
                                    class="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border-[1.5px] border-[#0b0c0e] bg-[#ffcd00]"
                                >
                                    <Check class="size-3.5 text-[#0b0c0e]" />
                                </span>
                                <span>{point}</span>
                            </li>
                        {/each}
                    </ul>
                </div>

                <div
                    class="min-w-0 lg:col-span-7 {i % 2 === 1 ? 'lg:order-1' : ''}"
                >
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
                                {spread.windowTitle}
                            </span>
                            <span class="brick-badge-1x bg-[#fff6cc]"
                                >{spread.badge}</span
                            >
                        </div>
                        <img
                            src={spread.image}
                            alt={spread.alt}
                            class="block w-full bg-white"
                            width="2880"
                            height="1800"
                            loading={i === 0 ? "eager" : "lazy"}
                        />
                    </div>
                </div>
            </div>
        </div>
    </section>
{/each}

<!-- Spread 05: CLI Reference -->
<section id="cli-reference" class="border-b-2 border-[#0b0c0e]">
    <div class="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div class="flex items-baseline gap-4">
            <span
                class="brick-step-numeral text-5xl sm:text-6xl"
                aria-hidden="true"
            >
                05
            </span>
            <div>
                <h2
                    class="text-2xl font-extrabold tracking-tight text-balance text-[#0b0c0e] sm:text-3xl"
                >
                    First-class CLI for scripting &amp; AI agents
                </h2>
                <p class="mt-2 max-w-2xl text-base/relaxed font-medium text-[#243138]">
                    Every batch and URL operation in the web UI is also
                    available from <code>scripts/redirects.ts</code> with
                    <code>--json</code> output and stdin piping.
                </p>
            </div>
        </div>

        <div class="mt-8 grid gap-4 md:grid-cols-2">
            {#each cliCommands as item (item.cmd)}
                <div class="brick-frame flex min-w-0 flex-col justify-between p-4">
                    <div class="flex items-center gap-2 text-xs font-bold text-[#243138]">
                        <Terminal class="size-3.5 text-[#0b0c0e]" />
                        <span>{item.desc}</span>
                    </div>
                    <pre
                        class="font-mono-code mt-3 overflow-x-auto rounded-lg border-2 border-[#0b0c0e] bg-[#17191c] px-3 py-2.5 text-xs text-[#f2f2f1]"><code>{item.cmd}</code></pre>
                </div>
            {/each}
        </div>
    </div>
</section>

<!-- Bottom CTA -->
<section class="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8">
    <div
        class="brick-callout flex flex-col items-start justify-between gap-6 bg-white p-8 sm:p-10 lg:flex-row lg:items-center"
    >
        <div class="max-w-xl">
            <h2
                class="text-2xl font-extrabold tracking-tight text-balance text-[#0b0c0e] sm:text-3xl"
            >
                Ready to verify your next migration?
            </h2>
            <p class="mt-2 text-base font-medium text-[#243138]">
                Free to use. Create your first batch and check every legacy URL
                before go-live.
            </p>
        </div>
        <div class="flex flex-wrap gap-3">
            <a
                href={primaryCta.href}
                class="brick-btn brick-btn-red px-6 py-3 text-base"
            >
                {primaryCta.label}
                <ArrowRight class="size-4" />
            </a>
            <a
                href="/contact"
                class="brick-btn brick-btn-white px-5 py-3 text-base"
            >
                Talk to us
            </a>
        </div>
    </div>
</section>
