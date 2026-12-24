<script lang="ts">
    import SeoMeta from "#lib/components/SeoMeta.svelte";
    import { enhance } from "$app/forms";
    import { onMount } from "svelte";
    import {
        MAX_CONTACT_EMAIL_LENGTH,
        MAX_CONTACT_MESSAGE_LENGTH,
        MAX_CONTACT_NAME_LENGTH,
    } from "#lib/contact.js";
    import { loadTurnstile, TURNSTILE_SITEKEY } from "#lib/turnstile.js";
    import { Mail, MessageSquare, CheckCircle2, ArrowRight } from "lucide-svelte";

    let { form } = $props();

    let submitting = $state(false);
    let turnstileContainer = $state<HTMLDivElement | undefined>(undefined);
    let contactWidgetId: string | undefined;

    onMount(() => {
        let active = true;

        loadTurnstile()
            .then((turnstile) => {
                if (!active || !turnstileContainer) {
                    return;
                }
                contactWidgetId = turnstile.render(turnstileContainer, {
                    sitekey: TURNSTILE_SITEKEY,
                    action: "contact",
                    theme: "light",
                });
            })
            .catch(() => {});

        return () => {
            active = false;
            if (contactWidgetId !== undefined) {
                window.turnstile?.remove(contactWidgetId);
                contactWidgetId = undefined;
            }
        };
    });
</script>

<SeoMeta
    title="Contact — Redirects Wizard"
    description="Questions about redirects, migrations, or getting your team set up? Get in touch with the Redirects Wizard team."
    ogImage="/images/og/contact.png"
    ogImageAlt="Contact Redirects Wizard — hello@redirectswizard.com"
/>

<section class="border-b-2 border-[#0b0c0e]">
    <div class="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div class="brick-frame-tinted max-w-3xl p-6 sm:p-8">
            <h1
                class="text-3xl font-extrabold tracking-tight text-balance text-[#0b0c0e] sm:text-5xl/[1.06]"
            >
                Get in touch
            </h1>
            <p class="mt-3 text-base/relaxed font-medium text-[#243138] sm:text-lg">
                Have a question about checking redirects, migrating a client
                site, or wiring up the CLI? Send us a note and we'll get right
                back to you.
            </p>
        </div>
    </div>
</section>

<section class="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
    <div class="grid gap-8 lg:grid-cols-12 lg:gap-10">
        <!-- Info column -->
        <div class="space-y-4 lg:col-span-5">
            <div class="brick-frame p-5">
                <div class="flex items-start gap-3.5">
                    <span
                        class="flex size-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#0b0c0e] bg-[#ffcd00] text-[#0b0c0e]"
                    >
                        <Mail class="size-5" />
                    </span>
                    <div>
                        <h2 class="text-base font-extrabold text-[#0b0c0e]">
                            Direct email
                        </h2>
                        <p class="mt-1 text-sm font-medium text-[#243138]">
                            Fastest route for urgent migration questions.
                        </p>
                        <a
                            class="font-mono-code mt-2 inline-block text-sm font-bold text-[#1269b5] underline underline-offset-4 hover:text-[#0b0c0e]"
                            href="mailto:hello@redirectswizard.com"
                        >
                            hello@redirectswizard.com
                        </a>
                    </div>
                </div>
            </div>

            <div class="brick-frame p-5">
                <div class="flex items-start gap-3.5">
                    <span
                        class="flex size-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#0b0c0e] bg-[#b8e7f8] text-[#0b0c0e]"
                    >
                        <MessageSquare class="size-5" />
                    </span>
                    <div>
                        <h2 class="text-base font-extrabold text-[#0b0c0e]">
                            In-app support
                        </h2>
                        <p class="mt-1 text-sm font-medium text-[#243138]">
                            Already signed in to Redirects Wizard? Use the
                            in-app feedback button and we'll see it right away.
                        </p>
                    </div>
                </div>
            </div>
        </div>

        <!-- Form column -->
        <div class="lg:col-span-7">
            <div class="brick-callout p-6 sm:p-8">
                {#if form?.success}
                    <div class="flex flex-col items-center py-10 text-center">
                        <div
                            class="flex size-14 items-center justify-center rounded-xl border-2 border-[#0b0c0e] bg-[#ffcd00] text-[#0b0c0e]"
                        >
                            <CheckCircle2 class="size-7" />
                        </div>
                        <h2 class="mt-4 text-xl font-extrabold text-[#0b0c0e]">
                            Thanks — we got your message
                        </h2>
                        <p class="mt-2 max-w-sm text-base font-medium text-[#243138]">
                            We'll reply to the email you provided as soon as we
                            can.
                        </p>
                    </div>
                {:else}
                    <form
                        method="POST"
                        class="space-y-5"
                        use:enhance={() => {
                            submitting = true;
                            return async ({ result, update }) => {
                                try {
                                    await update();
                                } finally {
                                    submitting = false;
                                    if (
                                        result.type !== "redirect" &&
                                        result.type !== "success" &&
                                        contactWidgetId !== undefined
                                    ) {
                                        window.turnstile?.reset(
                                            contactWidgetId,
                                        );
                                    }
                                }
                            };
                        }}
                    >
                        <div>
                            <label
                                for="name"
                                class="mb-1.5 block text-sm font-extrabold text-[#0b0c0e]"
                            >
                                Name
                            </label>
                            <input
                                id="name"
                                name="name"
                                type="text"
                                autocomplete="name"
                                value={form?.name ?? ""}
                                maxlength={MAX_CONTACT_NAME_LENGTH}
                                required
                                class="brick-input"
                                placeholder="Alex Rivera"
                            />
                        </div>

                        <div>
                            <label
                                for="email"
                                class="mb-1.5 block text-sm font-extrabold text-[#0b0c0e]"
                            >
                                Email
                            </label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                autocomplete="email"
                                value={form?.email ?? ""}
                                maxlength={MAX_CONTACT_EMAIL_LENGTH}
                                required
                                class="brick-input"
                                placeholder="alex@agency.com"
                            />
                        </div>

                        <div>
                            <label
                                for="message"
                                class="mb-1.5 block text-sm font-extrabold text-[#0b0c0e]"
                            >
                                Message
                            </label>
                            <textarea
                                id="message"
                                name="message"
                                rows={5}
                                placeholder="Tell us what you're migrating…"
                                maxlength={MAX_CONTACT_MESSAGE_LENGTH}
                                required
                                class="brick-input"
                            >{form?.message ?? ""}</textarea>
                        </div>

                        <div bind:this={turnstileContainer}></div>

                        {#if form?.error}
                            <p
                                class="rounded-lg border-2 border-[#0b0c0e] bg-[#fee2e2] px-3.5 py-2.5 text-sm font-bold text-[#991b1b]"
                            >
                                {form.error}
                            </p>
                        {/if}

                        <button
                            type="submit"
                            disabled={submitting}
                            class="brick-btn brick-btn-red px-6 py-3 text-base disabled:opacity-60"
                        >
                            {submitting ? "Sending…" : "Send message"}
                            <ArrowRight class="size-4" />
                        </button>
                    </form>
                {/if}
            </div>
        </div>
    </div>
</section>
