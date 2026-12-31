<script lang="ts">
    import { enhance } from "$app/forms";
    import SeoMeta from "#lib/components/SeoMeta.svelte";
    import * as AlertDialog from "#lib/components/ui/alert-dialog/index.js";
    import * as Dialog from "#lib/components/ui/dialog/index.js";
    import {
        ArrowLeft,
        Check,
        Clipboard,
        Eye,
        EyeOff,
        ExternalLink,
        FileText,
        RotateCw,
        Trash2,
    } from "lucide-svelte";

    type RedirectFormat = {
        id: string;
        label: string;
        filename: string;
        body: string;
    };

    type RedirectChainEntry = {
        url: string;
        status_code?: number | string;
        redirect_to?: string;
    };

    let { data, form } = $props();

    let hideAddressed = $state(false);
    let hidePending = $state(false);
    let checkingAll = $state(false);
    let checkingUrls = $state<Record<number, boolean>>({});
    let checkErrors = $state<Record<number, string>>({});
    let checkMessage = $state("");
    let urlRows = $state<typeof data.urls>([]);
    let redirectsOpen = $state(false);
    let redirectsLoading = $state(false);
    let redirectsError = $state("");
    let redirectFormats = $state<RedirectFormat[]>([]);
    let selectedFormatId = $state("apache");
    let copyMessage = $state("");
    let redirectCount = $state(0);
    let importingSitemap = $state(false);
    let sitemapCheckMessage = $state("");

    $effect(() => {
        urlRows = data.urls;
    });

    $effect(() => {
        if (redirectsOpen) {
            void loadRedirects();
        } else {
            copyMessage = "";
        }
    });

    const validBaseUrl = $derived(Boolean(data.batch.baseUrl));
    const addressedCount = $derived(
        urlRows.filter((url) => url.addressed).length,
    );
    const pendingCount = $derived(
        urlRows.filter((url) => !url.addressed).length,
    );
    const visibleUrls = $derived(
        urlRows.filter((url) => {
            if (hideAddressed && url.addressed) return false;
            if (hidePending && !url.addressed && url.redirectTo) return false;
            return true;
        }),
    );
    const selectedFormat = $derived(
        redirectFormats.find((format) => format.id === selectedFormatId) ??
            redirectFormats[0],
    );

    async function loadRedirects() {
        redirectsLoading = true;
        redirectsError = "";
        copyMessage = "";

        try {
            const response = await fetch(
                `/api/batches/${data.batch.id}/redirects`,
            );
            if (!response.ok) {
                redirectsError = "Could not load redirects.";
                return;
            }

            const payload = (await response.json()) as {
                formats: RedirectFormat[];
                count: number;
            };
            redirectFormats = payload.formats;
            redirectCount = payload.count;
            if (
                !payload.formats.some(
                    (format) => format.id === selectedFormatId,
                )
            ) {
                selectedFormatId = payload.formats[0]?.id ?? "apache";
            }
        } catch {
            redirectsError = "Could not load redirects.";
        } finally {
            redirectsLoading = false;
        }
    }

    function selectRedirectFormat(id: string) {
        selectedFormatId = id;
        copyMessage = "";
    }

    function copyWithFallback(text: string) {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        document.body.append(textarea);
        textarea.select();
        const copied = document.execCommand("copy");
        textarea.remove();

        if (!copied) {
            throw new Error("Copy command failed");
        }
    }

    function getRedirectEntries(
        response: (typeof data.urls)[number]["httpResponse"],
    ): RedirectChainEntry[] {
        if (!response) return [];

        if (response.redirect_chain?.length) {
            return response.redirect_chain.map((entry) => ({
                url: entry.url,
                status_code: entry.status_code,
                redirect_to: entry.redirect_to,
            }));
        }

        return (
            response.redirect_path?.map((url) => ({
                url,
            })) ?? []
        );
    }

    function getStatusCode(status: number | string) {
        return String(status);
    }

    function getDisplayUrl(value: string) {
        try {
            const baseUrl = new URL(data.batch.baseUrl);
            const candidate = new URL(value, baseUrl.origin);

            if (candidate.origin !== baseUrl.origin) return value;

            return `${candidate.pathname}${candidate.search}${candidate.hash}`;
        } catch {
            return value;
        }
    }

    function showBaseUrlLink(url: { url: string; baseUrl: string }) {
        if (!url.baseUrl) return false;
        try {
            return new URL(url.url).origin !== new URL(url.baseUrl).origin;
        } catch {
            return false;
        }
    }

    async function copySelectedRedirects() {
        if (!selectedFormat) return;

        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(selectedFormat.body);
            } else {
                copyWithFallback(selectedFormat.body);
            }
            copyMessage = "Copied";
        } catch {
            copyMessage = "Copy failed";
        }
    }

    async function recheck(id: number) {
        checkingUrls[id] = true;
        checkErrors[id] = "";

        try {
            const response = await fetch(`/api/urls/${id}/check`, {
                method: "POST",
            });
            if (response.ok) {
                const updated = await response.json();
                urlRows = urlRows.map((url) =>
                    url.id === id ? { ...url, ...updated } : url,
                );
            } else {
                checkErrors[id] = "Could not test URL.";
            }
        } catch {
            checkErrors[id] = "Could not test URL.";
        } finally {
            checkingUrls[id] = false;
        }
    }

    async function recheckMany(onlyUnaddressed: boolean) {
        checkingAll = true;
        checkMessage = "Checking URLs...";
        const targets = urlRows.filter(
            (url) => !onlyUnaddressed || !url.addressed,
        );

        for (const url of targets) {
            await recheck(url.id);
        }

        checkingAll = false;
        checkMessage = `Checked ${targets.length} URL${targets.length === 1 ? "" : "s"}.`;
    }

    /** Checks freshly imported sitemap URLs a few at a time. */
    async function checkImported(ids: number[]) {
        if (!ids.length || !validBaseUrl) return;
        const queue = [...ids];
        let done = 0;
        sitemapCheckMessage = `Checking imported URLs: 0 of ${ids.length}…`;

        await Promise.all(
            Array.from({ length: Math.min(6, ids.length) }, async () => {
                for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
                    await recheck(id);
                    done++;
                    sitemapCheckMessage = `Checking imported URLs: ${done} of ${ids.length}…`;
                }
            }),
        );

        sitemapCheckMessage = `Checked ${ids.length} imported URL${ids.length === 1 ? "" : "s"}.`;
    }

    async function updateRedirect(id: number, redirectTo: string) {
        const response = await fetch(`/api/urls/${id}`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ redirectTo }),
        });

        if (response.ok) {
            const updated = await response.json();
            urlRows = urlRows.map((url) =>
                url.id === id ? { ...url, ...updated } : url,
            );
        }
    }

    async function removeUrl(id: number) {
        const response = await fetch(`/api/urls/${id}`, { method: "DELETE" });
        if (response.ok) {
            urlRows = urlRows.filter((url) => url.id !== id);
        }
    }
</script>

<SeoMeta
    title={data.batch.baseUrl
        ? `${data.batch.baseUrl} — Redirects Wizard`
        : `Batch #${data.batch.id} — Redirects Wizard`}
    noindex
/>

<main class="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
    <div
        class="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
    >
        <div class="min-w-0">
            <a
                href="/dashboard"
                class="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1269b5] underline-offset-4 hover:text-[#0b0c0e] hover:underline"
            >
                <ArrowLeft class="size-4" />
                Back to batches
            </a>
            <h1
                class="mt-2 truncate text-2xl/tight font-extrabold tracking-tight text-[#0b0c0e] sm:text-3xl"
            >
                {data.batch.baseUrl || "New redirect batch"}
            </h1>
            <p class="mt-1 text-sm/6 font-medium text-[#243138]">
                Review live URL checks, add redirect targets, and export rewrite
                rules.
            </p>
        </div>

        {#if validBaseUrl}
            <Dialog.Root bind:open={redirectsOpen}>
                <Dialog.Trigger
                    class="brick-btn brick-btn-white w-full px-4 py-2.5 text-sm lg:w-auto"
                >
                    <FileText class="size-4" />
                    View redirects
                </Dialog.Trigger>
                <Dialog.Content
                    class="border-2 border-[#0b0c0e] bg-white text-[#0b0c0e] shadow-[0_6px_0_#0b0c0e] sm:max-w-4xl sm:rounded-2xl"
                >
                    <Dialog.Header>
                        <Dialog.Title class="text-xl font-extrabold text-[#0b0c0e]"
                            >Redirects</Dialog.Title
                        >
                        <Dialog.Description class="font-medium text-[#243138]">
                            {redirectCount} pending URL{redirectCount === 1
                                ? ""
                                : "s"} with redirect targets.
                        </Dialog.Description>
                    </Dialog.Header>

                    {#if redirectsLoading}
                        <div
                            class="rounded-xl border-2 border-[#0b0c0e] bg-[#f2f2f1] px-4 py-8 text-center text-sm font-bold text-[#243138]"
                        >
                            Loading redirects...
                        </div>
                    {:else if redirectsError}
                        <div
                            class="rounded-xl border-2 border-[#0b0c0e] bg-[#fee2e2] px-4 py-3 text-sm font-bold text-[#991b1b]"
                        >
                            {redirectsError}
                        </div>
                    {:else if selectedFormat}
                        <div class="flex flex-wrap gap-2">
                            {#each redirectFormats as format}
                                <button
                                    type="button"
                                    aria-pressed={selectedFormatId ===
                                        format.id}
                                    class="brick-btn-sm px-3 py-2 text-xs sm:text-sm {selectedFormatId ===
                                    format.id
                                        ? 'brick-btn-yellow'
                                        : 'brick-btn-white'}"
                                    onclick={() =>
                                        selectRedirectFormat(format.id)}
                                >
                                    {format.label}
                                </button>
                            {/each}
                        </div>

                        <div class="min-h-0 overflow-hidden">
                            <div
                                class="mb-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <span
                                    class="font-mono-code text-sm font-bold text-[#0b0c0e]"
                                >
                                    {selectedFormat.filename}
                                </span>
                                <button
                                    type="button"
                                    class="brick-btn-sm brick-btn-blue px-3.5 py-2 text-sm"
                                    onclick={copySelectedRedirects}
                                >
                                    {#if copyMessage === "Copied"}
                                        <Check class="size-4" />
                                    {:else}
                                        <Clipboard class="size-4" />
                                    {/if}
                                    {copyMessage || "Copy to clipboard"}
                                </button>
                            </div>
                            <pre
                                class="font-mono-code max-h-[52vh] min-h-72 overflow-auto rounded-xl border-2 border-[#0b0c0e] bg-[#17191c] p-4 text-sm/6 whitespace-pre-wrap text-[#f2f2f1]"><code
                                    >{selectedFormat.body}</code
                                ></pre>
                        </div>
                    {/if}
                </Dialog.Content>
            </Dialog.Root>
        {/if}
    </div>

    <div class="brick-surface mb-6 grid grid-cols-3 overflow-hidden">
        <div class="border-r-2 border-[#0b0c0e] bg-white p-4">
            <p
                class="font-mono-code truncate text-xs font-bold tracking-wide text-[#243138] uppercase"
            >
                Total URLs
            </p>
            <p
                class="mt-1 text-3xl/tight font-extrabold text-[#0b0c0e] tabular-nums"
            >
                {urlRows.length}
            </p>
        </div>
        <div class="border-r-2 border-[#0b0c0e] bg-white p-4">
            <p
                class="font-mono-code truncate text-xs font-bold tracking-wide text-[#243138] uppercase"
            >
                Addressed
            </p>
            <p
                class="mt-1 text-3xl/tight font-extrabold text-[#0d7c5f] tabular-nums"
            >
                {addressedCount}
            </p>
        </div>
        <div class="bg-white p-4">
            <p
                class="font-mono-code truncate text-xs font-bold tracking-wide text-[#243138] uppercase"
            >
                Open
            </p>
            <p
                class={`mt-1 text-3xl/tight font-extrabold tabular-nums ${pendingCount > 0 ? "text-[#d4322d]" : "text-[#0d7c5f]"}`}
            >
                {pendingCount}
            </p>
        </div>
    </div>

    {#if form?.message}
        <div
            class="mb-4 rounded-xl border-2 border-[#0b0c0e] bg-[#fff6cc] px-4 py-3 text-sm font-bold text-[#0b0c0e]"
        >
            {form.message}
        </div>
    {/if}
    {#if form?.success}
        <div
            class="mb-4 rounded-xl border-2 border-[#0b0c0e] bg-[#dcfce7] px-4 py-3 text-sm font-bold text-[#065f46]"
        >
            {form.success}
        </div>
    {/if}

    <section class="brick-surface p-4 sm:p-5">
        <form
            method="POST"
            action="?/updateBaseUrl"
            class="grid gap-3 lg:grid-cols-[1fr_auto]"
        >
            <div>
                <label
                    for="baseUrl"
                    class="mb-1.5 block text-sm font-extrabold text-[#0b0c0e]"
                    >Base URL</label
                >
                <input
                    id="baseUrl"
                    name="baseUrl"
                    value={data.batch.baseUrl}
                    placeholder="https://www.example.test"
                    class="brick-input"
                />
            </div>
            <div class="flex items-end">
                <button
                    type="submit"
                    class="brick-btn brick-btn-blue w-full px-5 py-2.5 text-sm lg:w-auto"
                >
                    Update URL
                </button>
            </div>
        </form>
    </section>

    {#if validBaseUrl}
        <section class="mt-7">
            <div
                class="mb-3 flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between"
            >
                <div>
                    <h2 class="text-xl font-extrabold text-[#0b0c0e]">URLs</h2>
                    <p class="font-mono-code text-xs font-bold text-[#243138]">
                        Showing {visibleUrls.length} of {urlRows.length} URL{urlRows.length ===
                        1
                            ? ""
                            : "s"}
                    </p>
                </div>
                {#if checkMessage}
                    <span class="brick-badge-1x bg-[#fff6cc]">
                        {checkMessage}
                    </span>
                {/if}
            </div>

            <div class="mb-4 flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    class="brick-btn-sm px-3 py-2 text-xs sm:text-sm {hideAddressed
                        ? 'brick-btn-yellow'
                        : 'brick-btn-white'}"
                    onclick={() => (hideAddressed = !hideAddressed)}
                >
                    {#if hideAddressed}<Eye class="size-4" /> Show addressed{:else}<EyeOff
                            class="size-4"
                        /> Hide addressed{/if}
                </button>
                <button
                    type="button"
                    class="brick-btn-sm px-3 py-2 text-xs sm:text-sm {hidePending
                        ? 'brick-btn-yellow'
                        : 'brick-btn-white'}"
                    onclick={() => (hidePending = !hidePending)}
                >
                    {#if hidePending}<Eye class="size-4" /> Show pending{:else}<EyeOff
                            class="size-4"
                        /> Hide pending{/if}
                </button>
                <button
                    type="button"
                    class="brick-btn-sm brick-btn-white px-3 py-2 text-xs sm:text-sm"
                    disabled={checkingAll}
                    onclick={() => recheckMany(true)}
                >
                    <RotateCw
                        class={`size-4 ${checkingAll ? "animate-spin" : ""}`}
                    /> Recheck unaddressed
                </button>
                <button
                    type="button"
                    class="brick-btn-sm brick-btn-white px-3 py-2 text-xs sm:text-sm"
                    disabled={checkingAll}
                    onclick={() => recheckMany(false)}
                >
                    <RotateCw
                        class={`size-4 ${checkingAll ? "animate-spin" : ""}`}
                    /> Recheck all
                </button>
            </div>

            <!-- Desktop Table -->
            <div class="brick-window hidden lg:block">
                <div class="overflow-x-auto">
                    <table class="w-full table-fixed">
                        <colgroup>
                            <col class="w-[33%]" />
                            <col class="w-[26%]" />
                            <col class="w-[23%]" />
                            <col class="w-[18%]" />
                        </colgroup>
                        <thead>
                            <tr
                                class="border-b-2 border-[#0b0c0e] bg-[#f2f2f1]"
                            >
                                <th
                                    scope="col"
                                    class="font-mono-code py-3 pr-4 pl-5 text-left text-xs font-extrabold tracking-wide text-[#0b0c0e] uppercase"
                                >
                                    URL
                                </th>
                                <th
                                    scope="col"
                                    class="font-mono-code px-4 py-3 text-left text-xs font-extrabold tracking-wide text-[#0b0c0e] uppercase"
                                >
                                    Redirect to
                                </th>
                                <th
                                    scope="col"
                                    class="font-mono-code px-4 py-3 text-left text-xs font-extrabold tracking-wide text-[#0b0c0e] uppercase"
                                >
                                    Status
                                </th>
                                <th
                                    scope="col"
                                    class="font-mono-code py-3 pr-5 pl-4 text-right text-xs font-extrabold tracking-wide text-[#0b0c0e] uppercase"
                                >
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {#each visibleUrls as url}
                                {@const isChecking = checkingUrls[url.id]}
                                <tr
                                    class="border-b border-[#0b0c0e]/20 transition-colors last:border-b-0 hover:bg-[#daf2f7]/40"
                                >
                                    <td class="py-3.5 pr-4 pl-5 align-top">
                                        <a
                                            href={url.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            class={`block min-w-0 text-sm/6 font-bold break-all whitespace-normal text-[#0b0c0e] hover:text-[#1269b5] ${url.addressed ? "line-through decoration-[#0b0c0e]/40" : ""}`}
                                            title={url.url}
                                        >
                                            {getDisplayUrl(url.url)}
                                        </a>
                                        {#if showBaseUrlLink(url)}
                                            <a
                                                href={url.baseUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                class="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#1269b5] underline underline-offset-4 hover:text-[#0b0c0e]"
                                                aria-label={`Open ${getDisplayUrl(url.url)} on base URL (opens in a new tab)`}
                                                title={url.baseUrl}
                                            >
                                                Open on base URL
                                                <ExternalLink class="size-3.5" />
                                            </a>
                                        {/if}
                                    </td>
                                    <td class="px-4 py-3.5 align-top">
                                        {#if !url.addressed}
                                            <input
                                                id={`redirect-${url.id}`}
                                                name={`redirect-${url.id}`}
                                                value={url.redirectTo ?? ""}
                                                placeholder="/"
                                                class="brick-input font-mono-code py-1.5 text-xs"
                                                onblur={(event: FocusEvent) =>
                                                    updateRedirect(
                                                        url.id,
                                                        (
                                                            event.currentTarget as HTMLInputElement
                                                        ).value,
                                                    )}
                                            />
                                        {:else if url.redirectTo}
                                            <span
                                                class="font-mono-code block truncate text-xs font-semibold text-[#243138]"
                                                title={url.redirectTo}
                                            >
                                                {getDisplayUrl(url.redirectTo)}
                                            </span>
                                        {:else}
                                            <span
                                                class="text-xs font-medium text-[#52616a]"
                                                >No redirect target</span
                                            >
                                        {/if}
                                    </td>
                                    <td class="px-4 py-3.5 align-top">
                                        <div class="min-w-0 space-y-1.5">
                                            <span
                                                class="brick-badge-1x {url.addressed
                                                    ? 'brick-badge-ok'
                                                    : 'brick-badge-open'}"
                                            >
                                                {url.addressed
                                                    ? "Addressed"
                                                    : "Open"}
                                            </span>
                                            {#if isChecking}
                                                <div
                                                    class="text-xs font-semibold text-[#243138]"
                                                >
                                                    Testing URL...
                                                </div>
                                            {:else if checkErrors[url.id]}
                                                <div
                                                    class="text-xs font-bold text-[#b82621]"
                                                >
                                                    {checkErrors[url.id]}
                                                </div>
                                            {:else if url.httpResponse}
                                                <div
                                                    class="font-mono-code text-xs font-bold text-[#0b0c0e]"
                                                >
                                                    Status: {url.httpResponse
                                                        .status_code}
                                                </div>
                                                {@const redirectEntries =
                                                    getRedirectEntries(
                                                        url.httpResponse,
                                                    )}
                                                {#if redirectEntries.length}
                                                    <ol
                                                        class="font-mono-code space-y-1 text-[11px]/5 whitespace-normal text-[#243138]"
                                                    >
                                                        {#each redirectEntries as redirect}
                                                            <li
                                                                class="flex min-w-0 items-start gap-1.5"
                                                            >
                                                                {#if redirect.status_code}
                                                                    <span
                                                                        class="shrink-0 rounded border border-[#0b0c0e] bg-[#f2f2f1] px-1 py-0.2 font-bold text-[#0b0c0e]"
                                                                    >
                                                                        {getStatusCode(
                                                                            redirect.status_code,
                                                                        )}
                                                                    </span>
                                                                {/if}
                                                                <span
                                                                    class="min-w-0 break-all"
                                                                    title={redirect.url}
                                                                >
                                                                    {getDisplayUrl(
                                                                        redirect.url,
                                                                    )}
                                                                </span>
                                                            </li>
                                                        {/each}
                                                    </ol>
                                                {/if}
                                            {/if}
                                        </div>
                                    </td>
                                    <td class="py-3.5 pr-5 pl-4 align-top">
                                        <div class="flex justify-end gap-1.5">
                                            {#if url.baseRedirectUrl}
                                                <a
                                                    href={url.baseRedirectUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    class="brick-btn-sm brick-btn-white px-2.5 py-1.5 text-xs"
                                                >
                                                    <ExternalLink
                                                        class="size-3.5"
                                                    /> Verify
                                                </a>
                                            {/if}
                                            <button
                                                type="button"
                                                class="brick-btn-sm brick-btn-white px-2.5 py-1.5 text-xs"
                                                disabled={isChecking}
                                                onclick={() => recheck(url.id)}
                                            >
                                                <RotateCw
                                                    class={`size-3.5 ${isChecking ? "animate-spin" : ""}`}
                                                />
                                                {isChecking
                                                    ? "Testing"
                                                    : "Test"}
                                            </button>
                                            <button
                                                type="button"
                                                class="brick-btn-sm brick-btn-danger-ghost p-1.5"
                                                aria-label="Remove URL"
                                                onclick={() =>
                                                    removeUrl(url.id)}
                                            >
                                                <Trash2 class="size-3.5" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            {/each}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Mobile Cards -->
            <div class="space-y-3 lg:hidden">
                {#each visibleUrls as url}
                    {@const isChecking = checkingUrls[url.id]}
                    <article class="brick-surface p-4">
                        <div class="flex items-start justify-between gap-3">
                            <a
                                href={url.url}
                                target="_blank"
                                rel="noreferrer"
                                class={`min-w-0 text-sm/6 font-bold wrap-break-word text-[#0b0c0e] ${url.addressed ? "line-through decoration-[#0b0c0e]/40" : ""}`}
                            >
                                {getDisplayUrl(url.url)}
                            </a>
                            <span
                                class="brick-badge-1x {url.addressed
                                    ? 'brick-badge-ok'
                                    : 'brick-badge-open'}"
                            >
                                {url.addressed ? "Addressed" : "Open"}
                            </span>
                        </div>
                        {#if showBaseUrlLink(url)}
                            <a
                                href={url.baseUrl}
                                target="_blank"
                                rel="noreferrer"
                                class="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#1269b5] underline underline-offset-4 hover:text-[#0b0c0e]"
                                aria-label={`Open ${getDisplayUrl(url.url)} on base URL (opens in a new tab)`}
                                title={url.baseUrl}
                            >
                                Open on base URL
                                <ExternalLink class="size-3.5" />
                            </a>
                        {/if}

                        {#if !url.addressed}
                            <div class="mt-3.5">
                                <label
                                    for={`redirect-mobile-${url.id}`}
                                    class="mb-1 block text-xs font-extrabold text-[#0b0c0e]"
                                >
                                    Redirect to
                                </label>
                                <input
                                    id={`redirect-mobile-${url.id}`}
                                    name={`redirect-mobile-${url.id}`}
                                    value={url.redirectTo ?? ""}
                                    placeholder="/"
                                    class="brick-input font-mono-code py-2 text-xs"
                                    onblur={(event: FocusEvent) =>
                                        updateRedirect(
                                            url.id,
                                            (
                                                event.currentTarget as HTMLInputElement
                                            ).value,
                                        )}
                                />
                                {#if url.baseRedirectUrl}
                                    <a
                                        href={url.baseRedirectUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        class="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#1269b5] underline underline-offset-4"
                                    >
                                        Verify target
                                        <ExternalLink class="size-3.5" />
                                    </a>
                                {/if}
                            </div>
                        {:else if url.redirectTo}
                            <div
                                class="font-mono-code mt-3 text-xs font-semibold text-[#243138]"
                            >
                                <span class="font-extrabold text-[#0b0c0e]"
                                    >Redirect:</span
                                >
                                {getDisplayUrl(url.redirectTo)}
                            </div>
                        {/if}

                        <div class="mt-3.5 flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                class="brick-btn-sm brick-btn-white px-3 py-1.5 text-xs"
                                disabled={isChecking}
                                onclick={() => recheck(url.id)}
                            >
                                <RotateCw
                                    class={`size-3.5 ${isChecking ? "animate-spin" : ""}`}
                                />
                                {isChecking ? "Testing" : "Test"}
                            </button>
                            <button
                                type="button"
                                class="brick-btn-sm brick-btn-danger-ghost p-1.5"
                                aria-label="Remove URL"
                                onclick={() => removeUrl(url.id)}
                            >
                                <Trash2 class="size-3.5" />
                            </button>
                        </div>

                        {#if isChecking}
                            <div class="mt-3 text-xs font-semibold text-[#243138]">
                                Testing URL...
                            </div>
                        {:else if checkErrors[url.id]}
                            <div class="mt-3 text-xs font-bold text-[#b82621]">
                                {checkErrors[url.id]}
                            </div>
                        {:else if url.httpResponse}
                            <div
                                class="font-mono-code mt-3 text-xs font-bold text-[#0b0c0e]"
                            >
                                Status: {url.httpResponse.status_code}
                                {#if getRedirectEntries(url.httpResponse).length}
                                    <ol
                                        class="mt-2 space-y-1 text-[11px] font-normal text-[#243138]"
                                    >
                                        {#each getRedirectEntries(url.httpResponse) as redirect}
                                            <li class="break-all">
                                                {#if redirect.status_code}
                                                    <span
                                                        class="mr-1 rounded border border-[#0b0c0e] bg-[#f2f2f1] px-1 py-0.2 font-bold text-[#0b0c0e]"
                                                    >
                                                        {getStatusCode(
                                                            redirect.status_code,
                                                        )}
                                                    </span>
                                                {/if}
                                                {getDisplayUrl(redirect.url)}
                                            </li>
                                        {/each}
                                    </ol>
                                {/if}
                            </div>
                        {/if}
                    </article>
                {/each}
            </div>
        </section>

        <section class="brick-surface mt-7 p-4 sm:p-5">
            <h2 class="text-lg font-extrabold text-[#0b0c0e]">
                Add URLs to test
            </h2>
            <form
                method="POST"
                action="?/addUrls"
                class="mt-3 space-y-3"
                use:enhance
            >
                <div>
                    <label
                        for="urls"
                        class="mb-1.5 block text-sm font-bold text-[#243138]"
                        >URLs, one per line</label
                    >
                    <textarea
                        id="urls"
                        name="urls"
                        rows={6}
                        class="brick-input font-mono-code text-xs"
                        placeholder="https://example.com/old-page"
                    ></textarea>
                </div>
                <button
                    type="submit"
                    class="brick-btn brick-btn-blue px-5 py-2.5 text-sm"
                >
                    Add URLs
                </button>
            </form>

            <form
                method="POST"
                action="?/importSitemap"
                class="mt-6 space-y-3 border-t-2 border-dashed border-[#0b0c0e]/20 pt-5"
                use:enhance={() => {
                    importingSitemap = true;
                    sitemapCheckMessage = "";
                    return async ({ result, update }) => {
                        try {
                            await update();
                        } finally {
                            importingSitemap = false;
                        }
                        if (
                            result.type === "success" &&
                            Array.isArray(result.data?.importedIds)
                        ) {
                            await checkImported(result.data.importedIds);
                        }
                    };
                }}
            >
                <div>
                    <label
                        for="sitemapUrl"
                        class="mb-1.5 block text-sm font-bold text-[#243138]"
                        >Or import every page from a sitemap</label
                    >
                    <input
                        id="sitemapUrl"
                        name="sitemapUrl"
                        type="text"
                        inputmode="url"
                        autocomplete="url"
                        value={form && "sitemapUrl" in form ? form.sitemapUrl : ""}
                        placeholder="https://example.com/sitemap.xml"
                        class="brick-input font-mono-code text-xs"
                        required
                    />
                    <p class="mt-1.5 text-xs font-medium text-[#243138]">
                        Sitemap indexes and .xml.gz files work too. Up to 500
                        pages are imported at a time.
                    </p>
                </div>
                <button
                    type="submit"
                    class="brick-btn brick-btn-blue px-5 py-2.5 text-sm"
                    disabled={importingSitemap}
                    aria-busy={importingSitemap}
                >
                    {importingSitemap ? "Importing…" : "Import sitemap"}
                </button>
                <div aria-live="polite" class="space-y-2">
                    {#if form && "sitemapMessage" in form && form.sitemapMessage}
                        <p
                            class="rounded-xl border-2 border-[#0b0c0e] bg-[#fff6cc] px-4 py-3 text-sm font-bold text-[#0b0c0e]"
                        >
                            {form.sitemapMessage}
                        </p>
                    {/if}
                    {#if form && "sitemapSuccess" in form && form.sitemapSuccess}
                        <p
                            class="rounded-xl border-2 border-[#0b0c0e] bg-[#dcfce7] px-4 py-3 text-sm font-bold text-[#065f46]"
                        >
                            {form.sitemapSuccess}
                        </p>
                    {/if}
                    {#if sitemapCheckMessage}
                        <p class="text-sm font-bold text-[#243138]">
                            {sitemapCheckMessage}
                        </p>
                    {/if}
                </div>
            </form>
        </section>
    {:else}
        <div
            class="brick-frame-tinted mt-5 px-4 py-3 text-sm font-bold text-[#0b0c0e]"
        >
            Enter a valid base URL before adding URLs.
        </div>
    {/if}

    <section class="mt-7 flex justify-end">
        <AlertDialog.Root>
            <AlertDialog.Trigger
                class="brick-btn-sm brick-btn-red px-4 py-2.5 text-sm"
            >
                Archive batch
            </AlertDialog.Trigger>
            <AlertDialog.Content
                class="mx-4 max-w-[calc(100%-2rem)] border-2 border-[#0b0c0e] bg-white text-[#0b0c0e] shadow-[0_6px_0_#0b0c0e] sm:rounded-2xl"
            >
                <AlertDialog.Header>
                    <AlertDialog.Title class="text-lg font-extrabold text-[#0b0c0e]">
                        Archive batch?
                    </AlertDialog.Title>
                    <AlertDialog.Description class="font-medium text-[#243138]">
                        This will hide {data.batch.baseUrl ||
                            "this redirect batch"} from your batches list. You can
                        no longer access it from the app after archiving.
                    </AlertDialog.Description>
                </AlertDialog.Header>
                <AlertDialog.Footer>
                    <AlertDialog.Cancel
                        class="brick-btn-sm brick-btn-white px-4 py-2 text-sm"
                        >Cancel</AlertDialog.Cancel
                    >
                    <form method="POST" action="?/archive">
                        <AlertDialog.Action
                            type="submit"
                            class="brick-btn-sm brick-btn-red px-4 py-2 text-sm"
                        >
                            Archive batch
                        </AlertDialog.Action>
                    </form>
                </AlertDialog.Footer>
            </AlertDialog.Content>
        </AlertDialog.Root>
    </section>
</main>
