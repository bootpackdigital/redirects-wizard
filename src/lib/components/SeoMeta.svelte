<script lang="ts">
    import { page } from "$app/state";
    import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from "#lib/seo.js";

    interface Props {
        title: string;
        description?: string;
        ogTitle?: string;
        ogImage?: string;
        ogImageAlt?: string;
        type?: "website" | "article";
        noindex?: boolean;
        jsonLd?: Record<string, unknown>;
    }

    let {
        title,
        description,
        ogTitle,
        ogImage = DEFAULT_OG_IMAGE,
        ogImageAlt,
        type = "website",
        noindex = false,
        jsonLd,
    }: Props = $props();

    const canonicalUrl = $derived(new URL(page.url.pathname, SITE_URL).href);
    const resolvedOgTitle = $derived(ogTitle ?? title);
    const resolvedOgImage = $derived(new URL(ogImage, SITE_URL).href);
    const resolvedOgImageAlt = $derived(ogImageAlt ?? resolvedOgTitle);
    const jsonLdTag = $derived(
        jsonLd
            ? `<${"script"} type="application/ld+json">${JSON.stringify(jsonLd).replaceAll("<", "\\u003c")}</${"script"}>`
            : undefined,
    );
</script>

<svelte:head>
    <title>{title}</title>
    {#if description}
        <meta name="description" content={description} />
    {/if}

    {#if noindex}
        <meta name="robots" content="noindex, nofollow" />
    {:else}
        <link rel="canonical" href={canonicalUrl} />

        <meta property="og:site_name" content={SITE_NAME} />
        <meta property="og:type" content={type} />
        <meta property="og:locale" content="en_US" />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:title" content={resolvedOgTitle} />
        {#if description}
            <meta property="og:description" content={description} />
        {/if}
        <meta property="og:image" content={resolvedOgImage} />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={resolvedOgImageAlt} />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={resolvedOgTitle} />
        {#if description}
            <meta name="twitter:description" content={description} />
        {/if}
        <meta name="twitter:image" content={resolvedOgImage} />
        <meta name="twitter:image:alt" content={resolvedOgImageAlt} />
    {/if}

    {#if jsonLdTag}
        {@html jsonLdTag}
    {/if}
</svelte:head>
