<script lang="ts">
    import "#lib/styles/brick.css";
    import { page } from "$app/state";
    import { Menu, X } from "lucide-svelte";

    let { data, children } = $props();

    let mobileOpen = $state(false);

    const nav = [
        { href: "/features", label: "Features" },
        { href: "/contact", label: "Contact" },
    ];

    const isActive = (href: string) => page.url.pathname === href;
</script>

<div class="brick-manual flex min-h-dvh flex-col">
    <header
        class="sticky top-0 z-40 border-b-2 border-[#0b0c0e] bg-[#b8e7f8]/95 backdrop-blur-xs"
    >
        <div
            class="mx-auto flex max-w-[1280px] items-center justify-between px-4 py-3 sm:px-6 lg:px-8"
        >
            <a
                href="/"
                class="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#0b0c0e] no-underline"
            >
                <span
                    class="flex size-9 items-center justify-center rounded-lg border-2 border-[#0b0c0e] bg-white"
                >
                    <img
                        src="/favicon.svg"
                        alt=""
                        class="size-6"
                        width="24"
                        height="24"
                    />
                </span>
                <span>Redirects Wizard</span>
            </a>

            <div class="hidden items-center gap-2 md:flex">
                <nav
                    aria-label="Primary"
                    class="mr-2 flex items-center gap-1"
                >
                    {#each nav as item (item.href)}
                        <a
                            href={item.href}
                            class="rounded-lg px-3.5 py-1.5 text-sm font-bold transition-colors {isActive(
                                item.href,
                            )
                                ? 'border-2 border-[#0b0c0e] bg-[#ffcd00] text-[#0b0c0e]'
                                : 'border-2 border-transparent text-[#0b0c0e] hover:border-[#0b0c0e] hover:bg-white/70'}"
                        >
                            {item.label}
                        </a>
                    {/each}
                    {#if !data.user}
                        <a
                            href="/login"
                            class="rounded-lg border-2 border-transparent px-3.5 py-1.5 text-sm font-bold text-[#0b0c0e] transition-colors hover:border-[#0b0c0e] hover:bg-white/70"
                        >
                            Sign in
                        </a>
                    {/if}
                </nav>

                {#if data.user}
                    <a
                        href="/dashboard"
                        class="brick-btn brick-btn-white px-4 py-2 text-sm"
                    >
                        Go to dashboard
                    </a>
                {:else}
                    <a
                        href="/register"
                        class="brick-btn brick-btn-white px-4 py-2 text-sm"
                    >
                        Start checking redirects
                    </a>
                {/if}
            </div>

            <button
                type="button"
                class="brick-btn brick-btn-white p-2 md:hidden"
                aria-label="Toggle menu"
                aria-expanded={mobileOpen}
                onclick={() => (mobileOpen = !mobileOpen)}
            >
                {#if mobileOpen}
                    <X class="size-5" />
                {:else}
                    <Menu class="size-5" />
                {/if}
            </button>
        </div>

        {#if mobileOpen}
            <div class="border-t-2 border-[#0b0c0e] bg-[#daf2f7] md:hidden">
                <nav
                    aria-label="Mobile"
                    class="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 py-4"
                >
                    {#each nav as item (item.href)}
                        <a
                            href={item.href}
                            class="rounded-lg border-2 border-[#0b0c0e] bg-white px-3.5 py-2.5 text-base font-bold text-[#0b0c0e]"
                            onclick={() => (mobileOpen = false)}
                        >
                            {item.label}
                        </a>
                    {/each}
                    <div class="mt-1 flex flex-col gap-2.5 pt-2">
                        {#if data.user}
                            <a
                                href="/dashboard"
                                class="brick-btn brick-btn-red w-full px-4 py-3 text-base"
                                onclick={() => (mobileOpen = false)}
                            >
                                Go to dashboard
                            </a>
                        {:else}
                            <a
                                href="/login"
                                class="brick-btn brick-btn-white w-full px-4 py-2.5 text-base"
                                onclick={() => (mobileOpen = false)}
                            >
                                Sign in
                            </a>
                            <a
                                href="/register"
                                class="brick-btn brick-btn-red w-full px-4 py-3 text-base"
                                onclick={() => (mobileOpen = false)}
                            >
                                Start checking redirects
                            </a>
                        {/if}
                    </div>
                </nav>
            </div>
        {/if}
    </header>

    <main class="flex-1">
        {@render children()}
    </main>

    <footer class="border-t-2 border-[#0b0c0e] bg-[#daf2f7]">
        <div
            class="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8"
        >
            <div
                class="grid gap-10 md:grid-cols-12 md:items-start"
            >
                <div class="md:col-span-5">
                    <a
                        href="/"
                        class="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#0b0c0e]"
                    >
                        <span
                            class="flex size-8 items-center justify-center rounded-lg border-2 border-[#0b0c0e] bg-white"
                        >
                            <img
                                src="/favicon.svg"
                                alt=""
                                class="size-5"
                                width="20"
                                height="20"
                            />
                        </span>
                        Redirects Wizard
                    </a>
                    <p class="mt-3 max-w-sm text-sm/6 font-medium text-[#243138]">
                        Verify every legacy URL against staging, inspect HTTP
                        redirect chains, and export clean server rules before
                        your migration goes live. Free for web agencies and
                        developers.
                    </p>
                    <p
                        class="font-mono-code mt-4 inline-flex items-center gap-2 rounded-md border-2 border-[#0b0c0e] bg-white px-2.5 py-1 text-xs font-bold text-[#0b0c0e]"
                    >
                        <span>1:1</span>
                        <span aria-hidden="true">·</span>
                        <span>6 FORMATS + CLI</span>
                    </p>
                </div>

                <div
                    class="grid grid-cols-1 gap-8 sm:grid-cols-3 md:col-span-7"
                >
                    <div>
                        <h3
                            class="font-mono-code text-xs font-bold tracking-wider text-[#0b0c0e] uppercase"
                        >
                            Product
                        </h3>
                        <ul class="mt-3 space-y-2 text-sm font-semibold text-[#243138]">
                            <li>
                                <a
                                    class="underline-offset-4 hover:text-[#0b0c0e] hover:underline"
                                    href="/features">Features</a
                                >
                            </li>
                            <li>
                                <a
                                    class="underline-offset-4 hover:text-[#0b0c0e] hover:underline"
                                    href="/register">Start free</a
                                >
                            </li>
                            <li>
                                <a
                                    class="underline-offset-4 hover:text-[#0b0c0e] hover:underline"
                                    href="/login">Sign in</a
                                >
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h3
                            class="font-mono-code text-xs font-bold tracking-wider text-[#0b0c0e] uppercase"
                        >
                            Company
                        </h3>
                        <ul class="mt-3 space-y-2 text-sm font-semibold text-[#243138]">
                            <li>
                                <a
                                    class="underline-offset-4 hover:text-[#0b0c0e] hover:underline"
                                    href="/contact">Contact</a
                                >
                            </li>
                            <li>
                                <a
                                    class="underline-offset-4 hover:text-[#0b0c0e] hover:underline"
                                    href="mailto:hello@redirectswizard.com"
                                    >hello@redirectswizard.com</a
                                >
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h3
                            class="font-mono-code text-xs font-bold tracking-wider text-[#0b0c0e] uppercase"
                        >
                            Legal
                        </h3>
                        <ul class="mt-3 space-y-2 text-sm font-semibold text-[#243138]">
                            <li>
                                <a
                                    class="underline-offset-4 hover:text-[#0b0c0e] hover:underline"
                                    href="/privacy">Privacy</a
                                >
                            </li>
                            <li>
                                <a
                                    class="underline-offset-4 hover:text-[#0b0c0e] hover:underline"
                                    href="/terms">Terms</a
                                >
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            <div
                class="mt-10 flex flex-col items-start justify-between gap-3 border-t-2 border-[#0b0c0e] pt-6 text-xs font-semibold text-[#243138] sm:flex-row sm:items-center"
            >
                <p>
                    © {new Date().getFullYear()} Redirects Wizard. All rights
                    reserved.
                </p>
                <p class="font-mono-code">HTTP 301 VERIFIED · ZERO 404S</p>
            </div>
        </div>
    </footer>
</div>
