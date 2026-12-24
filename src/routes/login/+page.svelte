<script lang="ts">
    import "#lib/styles/brick.css";
    import SeoMeta from "#lib/components/SeoMeta.svelte";
    import { authClient } from "#lib/auth-client.js";
    import { ArrowRight } from "lucide-svelte";

    let email = $state("");
    let password = $state("");
    let error = $state("");
    let submitting = $state(false);

    async function submit() {
        submitting = true;
        error = "";

        const result = await authClient.signIn.email({
            email,
            password,
        });

        submitting = false;

        if (result.error) {
            error = result.error.message ?? "Sign in failed.";
            return;
        }

        window.location.href = "/dashboard";
    }
</script>

<SeoMeta
    title="Sign in — Redirects Wizard"
    description="Sign in to Redirects Wizard to inspect open 404s, recheck staging URLs, and export verified 301 rules before launch."
    ogImage="/images/og/login.png"
    ogImageAlt="Sign in to Redirects Wizard"
/>

<div
    class="brick-manual flex min-h-dvh flex-col items-center justify-center px-4 py-12 sm:px-6 lg:px-8"
>
    <a
        href="/"
        class="mb-6 flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#0b0c0e] no-underline"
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

    <main class="w-full max-w-sm">
        <section class="brick-callout p-6 sm:p-7">
            <h1
                class="text-2xl/tight font-extrabold tracking-tight text-[#0b0c0e]"
            >
                Sign in
            </h1>
            <p class="mt-1.5 text-sm font-medium text-[#243138]">
                Pick up where you left off on your redirect batches.
            </p>

            <form
                class="mt-6 space-y-4"
                onsubmit={(event) => {
                    event.preventDefault();
                    submit();
                }}
            >
                <div>
                    <label
                        for="email"
                        class="mb-1.5 block text-sm font-extrabold text-[#0b0c0e]"
                        >Email</label
                    >
                    <input
                        id="email"
                        name="email"
                        type="email"
                        autocomplete="email"
                        bind:value={email}
                        required
                        class="brick-input"
                        placeholder="alex@agency.com"
                    />
                </div>
                <div>
                    <label
                        for="password"
                        class="mb-1.5 block text-sm font-extrabold text-[#0b0c0e]"
                        >Password</label
                    >
                    <input
                        id="password"
                        name="password"
                        type="password"
                        autocomplete="current-password"
                        bind:value={password}
                        required
                        class="brick-input"
                    />
                </div>
                {#if error}
                    <p
                        class="rounded-lg border-2 border-[#0b0c0e] bg-[#fee2e2] px-3.5 py-2.5 text-sm font-bold text-[#991b1b]"
                    >
                        {error}
                    </p>
                {/if}
                <button
                    type="submit"
                    class="brick-btn brick-btn-red w-full px-5 py-3 text-sm"
                    disabled={submitting}
                >
                    {submitting ? "Signing in…" : "Sign in"}
                    <ArrowRight class="size-4" />
                </button>
            </form>

            <p
                class="mt-5 border-t-2 border-[#0b0c0e]/15 pt-4 text-center text-sm font-medium text-[#243138]"
            >
                Need an account?
                <a
                    href="/register"
                    class="font-extrabold text-[#1269b5] underline underline-offset-4 hover:text-[#0b0c0e]"
                    >Create one free</a
                >
            </p>
        </section>
    </main>
</div>
