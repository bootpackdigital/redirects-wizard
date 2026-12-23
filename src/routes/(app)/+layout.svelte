<script lang="ts">
    import "#lib/styles/brick.css";
    import { page } from "$app/state";
    import { authClient } from "#lib/auth-client.js";
    import { LogOut } from "lucide-svelte";

    let { children } = $props();

    async function signOut() {
        await authClient.signOut();
        window.location.href = "/login";
    }

    const onDashboard = $derived(page.url.pathname === "/dashboard");
</script>

<div class="brick-manual flex min-h-dvh flex-col">
    <header
        class="sticky top-0 z-40 border-b-2 border-[#0b0c0e] bg-[#b8e7f8]/95 backdrop-blur-xs"
    >
        <div
            class="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8"
        >
            <a
                href="/dashboard"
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

            <nav aria-label="App navigation" class="flex items-center gap-2.5">
                <a
                    href="/dashboard"
                    class="hidden rounded-lg px-3.5 py-1.5 text-sm font-bold transition-colors sm:inline-flex {onDashboard
                        ? 'border-2 border-[#0b0c0e] bg-[#ffcd00] text-[#0b0c0e]'
                        : 'border-2 border-transparent text-[#0b0c0e] hover:border-[#0b0c0e] hover:bg-white/70'}"
                >
                    Batches
                </a>
                <button
                    type="button"
                    class="brick-btn-sm brick-btn-white px-3.5 py-2 text-sm"
                    onclick={signOut}
                >
                    <LogOut class="size-4" />
                    <span>Sign out</span>
                </button>
            </nav>
        </div>
    </header>

    <div class="flex-1">
        {@render children()}
    </div>
</div>
