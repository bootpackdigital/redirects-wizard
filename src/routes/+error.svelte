<script lang="ts">
    import "#lib/styles/brick.css";
    import SeoMeta from "#lib/components/SeoMeta.svelte";
    import { page } from "$app/state";
    import {
        ArrowLeft,
        Home,
        SearchX,
        ShieldAlert,
        ServerCrash,
    } from "lucide-svelte";

    const status = $derived(page.status);
    const isNotFound = $derived(status === 404);
    const isForbidden = $derived(status === 403 || status === 401);

    const heading = $derived(
        isNotFound
            ? "Page not found"
            : isForbidden
                ? "Access denied"
                : status === 500
                    ? "Something went wrong"
                    : "An error occurred",
    );

    const message = $derived(
        isNotFound
            ? "The page you're looking for doesn't exist or may have been moved to a different URL."
            : isForbidden
                ? "You don't have permission to view this page. Try signing in with a different account."
                : (page.error?.message ??
                    "We ran into an unexpected problem. Please try again in a moment."),
    );
</script>

<SeoMeta
    title={`${isNotFound ? "Page not found" : `Error ${status}`} — Redirects Wizard`}
    noindex
/>

<div
    class="brick-manual flex min-h-dvh flex-col items-center justify-center px-4 py-16 sm:px-6 lg:px-8"
>
    <div class="brick-callout mx-auto w-full max-w-md p-8 text-center">
        <div
            class="mx-auto flex size-14 items-center justify-center rounded-xl border-2 border-[#0b0c0e] bg-[#ffcd00] text-[#0b0c0e]"
        >
            {#if isNotFound}
                <SearchX class="size-7" />
            {:else if isForbidden}
                <ShieldAlert class="size-7" />
            {:else}
                <ServerCrash class="size-7" />
            {/if}
        </div>

        <p
            class="brick-step-numeral mt-5 text-6xl"
        >
            {status}
        </p>

        <h1
            class="mt-3 text-2xl font-extrabold tracking-tight text-balance text-[#0b0c0e]"
        >
            {heading}
        </h1>

        <p
            class="mx-auto mt-2.5 max-w-sm text-sm/relaxed font-medium text-pretty text-[#243138]"
        >
            {message}
        </p>

        <div
            class="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
            <a href="/" class="brick-btn brick-btn-red w-full px-5 py-2.5 text-sm sm:w-auto">
                <Home class="size-4" />
                Back to home
            </a>
            <button
                type="button"
                class="brick-btn brick-btn-white w-full px-5 py-2.5 text-sm sm:w-auto"
                onclick={() => history.back()}
            >
                <ArrowLeft class="size-4" />
                Go back
            </button>
        </div>
    </div>
</div>
