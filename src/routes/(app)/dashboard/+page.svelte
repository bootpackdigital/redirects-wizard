<script lang="ts">
    import { enhance } from "$app/forms";
    import SeoMeta from "#lib/components/SeoMeta.svelte";
    import * as Sheet from "#lib/components/ui/sheet/index.js";
    import { urlSortKey } from "#lib/utils.js";
    import {
        Check,
        ExternalLink,
        FolderPlus,
        ImageOff,
        Loader2,
        Plus,
        RotateCw,
        Search,
        Upload,
    } from "lucide-svelte";

    let { data, form } = $props();

    let createOpen = $state(false);
    let creating = $state(false);

    let refreshing = $state<Record<number, boolean>>({});
    let uploading = $state<Record<number, boolean>>({});
    // Screenshots whose image request failed after the page loaded (the file was
    // removed, or the request errored) — shown as the placeholder instead.
    let brokenScreenshots = $state<Record<number, boolean>>({});

    let query = $state("");
    let sort = $state<"recent" | "name" | "needs-work">("recent");

    const totalRedirects = $derived(
        data.batches.reduce((sum, batch) => sum + batch.urlCount, 0),
    );
    const pendingRedirects = $derived(
        data.batches.reduce((sum, batch) => sum + batch.remainingCount, 0),
    );
    const completedBatches = $derived(
        data.batches.filter(
            (batch) => batch.urlCount > 0 && batch.remainingCount === 0,
        ).length,
    );

    const filteredBatches = $derived.by(() => {
        const needle = query.trim().toLowerCase();
        const matches = needle
            ? data.batches.filter((batch) =>
                  batch.baseUrl.toLowerCase().includes(needle),
              )
            : [...data.batches];

        return matches.sort((a, b) => {
            if (sort === "name")
                return urlSortKey(a.baseUrl).localeCompare(
                    urlSortKey(b.baseUrl),
                );
            if (sort === "needs-work")
                return b.remainingCount - a.remainingCount;
            return (
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            );
        });
    });

    function screenshotUrl(batch: {
        id: number;
        screenshotUpdatedAt: Date | null;
    }) {
        if (!batch.screenshotUpdatedAt || brokenScreenshots[batch.id])
            return null;
        const version = new Date(batch.screenshotUpdatedAt).getTime();
        return `/api/screenshot/${batch.id}?v=${version}`;
    }
</script>

<SeoMeta title="Dashboard — Redirects Wizard" noindex />

<Sheet.Root bind:open={createOpen}>
    <main class="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        {#if form?.success}
            <div
                class="mb-5 rounded-xl border-2 border-[#0b0c0e] bg-[#dcfce7] px-4 py-3 text-sm font-bold text-[#065f46]"
            >
                {form.success}
            </div>
        {:else if form?.message}
            <div
                class="mb-5 rounded-xl border-2 border-[#0b0c0e] bg-[#fee2e2] px-4 py-3 text-sm font-bold text-[#991b1b]"
            >
                {form.message}
            </div>
        {/if}

        <div
            class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
            <div>
                <h1
                    class="text-3xl/tight font-extrabold tracking-tight text-[#0b0c0e]"
                >
                    Redirect Batches
                </h1>
                <p class="mt-1 text-sm/6 font-medium text-[#243138]">
                    Manage redirect checks and export redirect rules.
                </p>
            </div>
            <Sheet.Trigger>
                {#snippet child({ props })}
                    <button
                        {...props}
                        type="button"
                        class="brick-btn brick-btn-red px-4 py-2.5 text-sm"
                    >
                        <Plus class="size-4" /> New batch
                    </button>
                {/snippet}
            </Sheet.Trigger>
        </div>

        {#if data.batches.length}
            <div
                class="brick-surface mb-6 grid grid-cols-2 overflow-hidden md:grid-cols-4"
            >
                <div
                    class="border-r-2 border-b-2 border-[#0b0c0e] bg-white p-4 md:border-b-0"
                >
                    <p
                        class="font-mono-code truncate text-xs font-bold tracking-wide text-[#243138] uppercase"
                    >
                        Batches
                    </p>
                    <p
                        class="mt-1 text-3xl/tight font-extrabold text-[#0b0c0e] tabular-nums"
                    >
                        {data.batches.length}
                    </p>
                </div>
                <div
                    class="border-b-2 border-[#0b0c0e] bg-white p-4 md:border-r-2 md:border-b-0"
                >
                    <p
                        class="font-mono-code truncate text-xs font-bold tracking-wide text-[#243138] uppercase"
                    >
                        Completed
                    </p>
                    <p
                        class="mt-1 text-3xl/tight font-extrabold text-[#0d7c5f] tabular-nums"
                    >
                        {completedBatches}
                    </p>
                </div>
                <div
                    class="border-r-2 border-[#0b0c0e] bg-white p-4"
                >
                    <p
                        class="font-mono-code truncate text-xs font-bold tracking-wide text-[#243138] uppercase"
                    >
                        Total redirects
                    </p>
                    <p
                        class="mt-1 text-3xl/tight font-extrabold text-[#0b0c0e] tabular-nums"
                    >
                        {totalRedirects}
                    </p>
                </div>
                <div class="bg-white p-4">
                    <p
                        class="font-mono-code truncate text-xs font-bold tracking-wide text-[#243138] uppercase"
                    >
                        Still pending
                    </p>
                    <p
                        class="mt-1 text-3xl/tight font-extrabold tabular-nums {pendingRedirects >
                        0
                            ? 'text-[#d4322d]'
                            : 'text-[#0d7c5f]'}"
                    >
                        {pendingRedirects}
                    </p>
                </div>
            </div>

            <div
                class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
                <div class="relative sm:max-w-xs sm:flex-1">
                    <Search
                        class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#243138]"
                    />
                    <input
                        type="search"
                        placeholder="Search by URL…"
                        bind:value={query}
                        class="brick-input py-2 pl-10 text-sm"
                        aria-label="Search batches by URL"
                    />
                </div>
                <label
                    class="flex items-center gap-2.5 text-sm font-bold text-[#0b0c0e]"
                >
                    <span>Sort</span>
                    <select
                        bind:value={sort}
                        class="rounded-lg border-2 border-[#0b0c0e] bg-white py-2 pr-8 pl-3 text-sm font-bold text-[#0b0c0e] focus:outline-3 focus:outline-[#1269b5]"
                    >
                        <option value="recent">Most recent</option>
                        <option value="needs-work">Needs work</option>
                        <option value="name">URL (A–Z)</option>
                    </select>
                </label>
            </div>

            {#if filteredBatches.length}
                <div class="@container">
                    <div class="grid gap-5 @3xl:grid-cols-2 @6xl:grid-cols-3">
                        {#each filteredBatches as batch (batch.id)}
                            {@const addressed =
                                batch.urlCount - batch.remainingCount}
                            {@const percent =
                                batch.urlCount > 0
                                    ? Math.round(
                                          (addressed / batch.urlCount) * 100,
                                      )
                                    : 0}
                            {@const complete =
                                batch.urlCount > 0 &&
                                batch.remainingCount === 0}
                            <article class="brick-window group flex flex-col">
                                <div
                                    class="relative border-b-2 border-[#0b0c0e] bg-[#f2f2f1]"
                                >
                                    <a
                                        href={`/batch/${batch.id}`}
                                        aria-label={`Manage ${batch.baseUrl}`}
                                        class="block"
                                    >
                                        {#if screenshotUrl(batch)}
                                            <img
                                                src={screenshotUrl(batch)}
                                                alt={`${batch.baseUrl} screenshot`}
                                                class="aspect-video w-full bg-[#f2f2f1] object-cover transition group-hover:opacity-95"
                                                loading="lazy"
                                                onerror={() =>
                                                    (brokenScreenshots[
                                                        batch.id
                                                    ] = true)}
                                            />
                                        {:else}
                                            <div
                                                class="flex aspect-video w-full flex-col items-center justify-center gap-1.5 bg-[#daf2f7] text-sm font-bold text-[#243138]"
                                            >
                                                <ImageOff class="size-5" />
                                                {brokenScreenshots[batch.id]
                                                    ? "Screenshot unavailable"
                                                    : "No screenshot yet"}
                                            </div>
                                        {/if}
                                    </a>
                                    <div
                                        class="absolute top-2.5 right-2.5 flex gap-1.5"
                                    >
                                        <form
                                            method="POST"
                                            action="?/uploadScreenshot"
                                            enctype="multipart/form-data"
                                            class="contents"
                                            use:enhance={() => {
                                                uploading[batch.id] = true;
                                                return async ({ update }) => {
                                                    await update({
                                                        reset: true,
                                                    });
                                                    delete brokenScreenshots[
                                                        batch.id
                                                    ];
                                                    uploading[batch.id] = false;
                                                };
                                            }}
                                        >
                                            <input
                                                type="hidden"
                                                name="batchId"
                                                value={batch.id}
                                            />
                                            <label
                                                title="Upload screenshot"
                                                aria-label="Upload screenshot"
                                                class="brick-btn-sm brick-btn-white p-1.5 {uploading[
                                                    batch.id
                                                ]
                                                    ? 'pointer-events-none opacity-60'
                                                    : ''}"
                                            >
                                                {#if uploading[batch.id]}
                                                    <Loader2
                                                        class="size-4 animate-spin"
                                                    />
                                                {:else}
                                                    <Upload class="size-4" />
                                                {/if}
                                                <input
                                                    type="file"
                                                    name="screenshot"
                                                    accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                                                    class="sr-only"
                                                    disabled={uploading[
                                                        batch.id
                                                    ]}
                                                    onchange={(event) => {
                                                        if (
                                                            event.currentTarget
                                                                .files?.length
                                                        ) {
                                                            event.currentTarget.form?.requestSubmit();
                                                        }
                                                    }}
                                                />
                                            </label>
                                        </form>
                                        <form
                                            method="POST"
                                            action="?/refreshScreenshot"
                                            class="contents"
                                            use:enhance={() => {
                                                refreshing[batch.id] = true;
                                                return async ({ update }) => {
                                                    await update();
                                                    delete brokenScreenshots[
                                                        batch.id
                                                    ];
                                                    refreshing[batch.id] =
                                                        false;
                                                };
                                            }}
                                        >
                                            <input
                                                type="hidden"
                                                name="batchId"
                                                value={batch.id}
                                            />
                                            <button
                                                type="submit"
                                                disabled={refreshing[batch.id]}
                                                title="Refresh screenshot"
                                                aria-label="Refresh screenshot"
                                                class="brick-btn-sm brick-btn-white p-1.5"
                                            >
                                                <RotateCw
                                                    class={`size-4 ${refreshing[batch.id] ? "animate-spin" : ""}`}
                                                />
                                            </button>
                                        </form>
                                    </div>
                                </div>

                                <div
                                    class="flex flex-1 flex-col justify-between space-y-4 p-4"
                                >
                                    <div class="space-y-2.5">
                                        <a
                                            href={`/batch/${batch.id}`}
                                            class="block truncate text-base/6 font-extrabold text-[#0b0c0e] hover:text-[#1269b5]"
                                        >
                                            {batch.baseUrl}
                                        </a>
                                        <div
                                            class="flex flex-wrap items-center gap-2"
                                        >
                                            {#if complete}
                                                <span
                                                    class="brick-badge-1x brick-badge-ok"
                                                >
                                                    <Check class="size-3" />
                                                    Complete
                                                </span>
                                            {:else if batch.urlCount > 0}
                                                <span
                                                    class="brick-badge-1x brick-badge-open"
                                                >
                                                    {batch.remainingCount}
                                                    pending
                                                </span>
                                            {:else}
                                                <span class="brick-badge-1x">
                                                    No redirects yet
                                                </span>
                                            {/if}
                                            <span
                                                class="font-mono-code text-xs font-semibold text-[#243138]"
                                            >
                                                {new Date(
                                                    batch.createdAt,
                                                ).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </div>

                                    <div class="space-y-1.5">
                                        <div
                                            class="font-mono-code flex items-center justify-between text-xs font-bold text-[#243138]"
                                        >
                                            <span>
                                                {addressed} / {batch.urlCount}
                                                addressed
                                            </span>
                                            <span class="text-[#0b0c0e]">
                                                {percent}%
                                            </span>
                                        </div>
                                        <div
                                            class="h-2.5 w-full overflow-hidden rounded-full border-[1.5px] border-[#0b0c0e] bg-[#f2f2f1]"
                                            role="progressbar"
                                            aria-valuenow={percent}
                                            aria-valuemin={0}
                                            aria-valuemax={100}
                                            aria-label={`${percent}% of redirects addressed`}
                                        >
                                            <div
                                                class="h-full transition-[width] {complete
                                                    ? 'bg-[#0d7c5f]'
                                                    : 'bg-[#1269b5]'} w-(--progress)"
                                                style="--progress: {percent}%"
                                            ></div>
                                        </div>
                                    </div>

                                    <div
                                        class="flex items-center justify-between gap-3 pt-1"
                                    >
                                        <a
                                            href={`/batch/${batch.id}`}
                                            class="brick-btn-sm brick-btn-white px-3.5 py-2 text-sm"
                                        >
                                            Manage
                                        </a>
                                        <a
                                            href={batch.baseUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-bold text-[#0b0c0e] underline-offset-4 hover:text-[#1269b5] hover:underline"
                                        >
                                            Visit
                                            <ExternalLink class="size-4" />
                                        </a>
                                    </div>
                                </div>
                            </article>
                        {/each}
                    </div>
                </div>
            {:else}
                <div class="brick-surface p-8 text-center">
                    <p class="text-base font-bold text-[#0b0c0e]">
                        No batches match “{query}”.
                    </p>
                    <button
                        type="button"
                        class="brick-btn-sm brick-btn-white mt-3 px-4 py-2 text-sm"
                        onclick={() => (query = "")}
                    >
                        Clear search
                    </button>
                </div>
            {/if}
        {:else}
            <div
                class="brick-surface flex flex-col items-center px-6 py-16 text-center"
            >
                <div
                    class="flex size-14 items-center justify-center rounded-xl border-2 border-[#0b0c0e] bg-[#ffcd00] text-[#0b0c0e]"
                >
                    <FolderPlus class="size-7" />
                </div>
                <h2 class="mt-4 text-xl font-extrabold text-[#0b0c0e]">
                    Create your first redirect batch
                </h2>
                <p class="mt-2 max-w-md text-sm/6 font-medium text-[#243138]">
                    A batch groups the redirects you want to check against a dev
                    or staging site, then generates redirect rules for Apache,
                    nginx, Caddy, Netlify, Next.js, and Astro.
                </p>
                <Sheet.Trigger>
                    {#snippet child({ props })}
                        <button
                            {...props}
                            type="button"
                            class="brick-btn brick-btn-red mt-6 px-5 py-2.5 text-sm"
                        >
                            <Plus class="size-4" /> New batch
                        </button>
                    {/snippet}
                </Sheet.Trigger>
            </div>
        {/if}
    </main>

    <Sheet.Content
        class="border-l-2 border-[#0b0c0e] bg-[#daf2f7] text-[#0b0c0e]"
    >
        <Sheet.Header>
            <Sheet.Title class="text-xl font-extrabold text-[#0b0c0e]"
                >New redirect batch</Sheet.Title
            >
            <Sheet.Description class="font-medium text-[#243138]">
                Enter the Base URL — the site you're checking the redirects
                against, whether that's a dev, staging, or live site. You'll add
                the redirects to check after creating the batch.
            </Sheet.Description>
        </Sheet.Header>

        <form
            method="POST"
            action="?/create"
            class="flex flex-1 flex-col gap-6"
            use:enhance={() => {
                creating = true;
                return async ({ update }) => {
                    await update();
                    creating = false;
                };
            }}
        >
            <div class="space-y-1.5">
                <label
                    for="new-batch-base-url"
                    class="block text-sm font-extrabold text-[#0b0c0e]"
                >
                    Base URL
                </label>
                <input
                    id="new-batch-base-url"
                    name="baseUrl"
                    type="url"
                    value={form?.baseUrl ?? ""}
                    placeholder="https://www.example.test"
                    autocomplete="off"
                    required
                    class="brick-input"
                />
                <p class="text-xs/5 font-medium text-[#243138]">
                    The site you're checking the redirects against — a dev,
                    staging, or live site.
                </p>
                {#if form?.message}
                    <p
                        class="rounded-lg border-2 border-[#0b0c0e] bg-[#fee2e2] px-3 py-2 text-xs font-bold text-[#991b1b]"
                    >
                        {form.message}
                    </p>
                {/if}
            </div>

            <Sheet.Footer showCloseButton>
                <button
                    type="submit"
                    disabled={creating}
                    class="brick-btn brick-btn-red px-5 py-2.5 text-sm"
                >
                    {creating ? "Creating…" : "Create batch"}
                </button>
            </Sheet.Footer>
        </form>
    </Sheet.Content>
</Sheet.Root>
