<script lang="ts">
    import "#lib/styles/brick.css";
    import SeoMeta from "#lib/components/SeoMeta.svelte";
    import { onMount } from "svelte";
    import { authClient } from "#lib/auth-client.js";
    import {
        loadTurnstile,
        TURNSTILE_HEADER,
        TURNSTILE_SITEKEY,
    } from "#lib/turnstile.js";
    import { ArrowRight } from "lucide-svelte";

    let name = $state("");
    let email = $state("");
    let password = $state("");
    let error = $state("");
    let submitting = $state(false);
    let turnstileContainer = $state<HTMLDivElement | undefined>(undefined);
    let signupWidgetId: string | undefined;

    onMount(() => {
        let active = true;

        loadTurnstile()
            .then((turnstile) => {
                if (!active || !turnstileContainer) {
                    return;
                }
                signupWidgetId = turnstile.render(turnstileContainer, {
                    sitekey: TURNSTILE_SITEKEY,
                    action: "signup",
                    theme: "light",
                });
            })
            .catch(() => {});

        return () => {
            active = false;
            if (signupWidgetId !== undefined) {
                window.turnstile?.remove(signupWidgetId);
                signupWidgetId = undefined;
            }
        };
    });

    async function submit(form: HTMLFormElement) {
        submitting = true;
        error = "";

        const formToken = new FormData(form).get("cf-turnstile-response");
        const token =
            typeof formToken === "string" && formToken.length > 0
                ? formToken
                : (window.turnstile?.getResponse(signupWidgetId) ?? "");

        let succeeded = false;
        try {
            const result = await authClient.signUp.email({
                name,
                email,
                password,
                fetchOptions: {
                    headers: {
                        [TURNSTILE_HEADER]: token,
                    },
                },
            });

            if (result.error) {
                error = result.error.message ?? "Registration failed.";
                return;
            }

            succeeded = true;
            window.location.href = "/dashboard";
        } finally {
            submitting = false;
            if (!succeeded && signupWidgetId !== undefined) {
                window.turnstile?.reset(signupWidgetId);
            }
        }
    }
</script>

<SeoMeta
    title="Create account — Redirects Wizard"
    description="Create a free Redirects Wizard account to verify legacy URLs against staging and export clean 301 redirect rules for 6 server stacks."
    ogImage="/images/og/register.png"
    ogImageAlt="Start checking redirects free with Redirects Wizard"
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
                Create account
            </h1>
            <p class="mt-1.5 text-sm font-medium text-[#243138]">
                Free for web agencies and developers. Start checking redirects
                in minutes.
            </p>

            <form
                class="mt-6 space-y-4"
                onsubmit={(event) => {
                    event.preventDefault();
                    submit(event.currentTarget);
                }}
            >
                <div>
                    <label
                        for="name"
                        class="mb-1.5 block text-sm font-extrabold text-[#0b0c0e]"
                        >Name</label
                    >
                    <input
                        id="name"
                        name="name"
                        type="text"
                        autocomplete="name"
                        bind:value={name}
                        required
                        class="brick-input"
                        placeholder="Alex Rivera"
                    />
                </div>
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
                        autocomplete="new-password"
                        bind:value={password}
                        required
                        class="brick-input"
                    />
                </div>
                <div bind:this={turnstileContainer}></div>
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
                    {submitting ? "Creating…" : "Create account"}
                    <ArrowRight class="size-4" />
                </button>
            </form>

            <p
                class="mt-5 border-t-2 border-[#0b0c0e]/15 pt-4 text-center text-sm font-medium text-[#243138]"
            >
                Already have an account?
                <a
                    href="/login"
                    class="font-extrabold text-[#1269b5] underline underline-offset-4 hover:text-[#0b0c0e]"
                    >Sign in</a
                >
            </p>
        </section>
    </main>
</div>
