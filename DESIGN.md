---
name: Redirects Wizard Marketing
description: Brick Build Instructions — sky-blue stud-grid spreads, crisp 2px ink-black keylines, 1:1 call-out boxes, and real app screenshots for zero-404 site migrations.
world: "games-toys-physics-play-brick-build-instructions"
colors:
    brick-sky: "#b8e7f8"
    brick-sky-soft: "#daf2f7"
    brick-sky-deep: "#96d7f2"
    brick-paper: "#ffffff"
    brick-plate: "#f2f2f1"
    brick-ink: "#0b0c0e"
    brick-ink-muted: "#243138"
    brick-red: "#d4322d"
    brick-red-hover: "#b82621"
    brick-blue: "#1269b5"
    brick-blue-hover: "#0d5391"
    brick-yellow: "#ffcd00"
    brick-yellow-soft: "#fff6cc"
    brick-green: "#0d7c5f"
    brick-code-bg: "#17191c"
typography:
    display:
        fontFamily: "'Noto Sans', system-ui, sans-serif"
        fontSize: "2.85rem"
        fontWeight: 800
        lineHeight: 1.06
        letterSpacing: "-0.025em"
    step-numeral:
        fontFamily: "'Noto Sans', system-ui, sans-serif"
        fontSize: "4.25rem"
        fontWeight: 900
        lineHeight: 0.85
        letterSpacing: "-0.04em"
    headline:
        fontFamily: "'Noto Sans', system-ui, sans-serif"
        fontSize: "1.875rem"
        fontWeight: 800
        lineHeight: 1.15
        letterSpacing: "-0.02em"
    body:
        fontFamily: "'Noto Sans', system-ui, sans-serif"
        fontSize: "1rem"
        fontWeight: 500
        lineHeight: 1.6
        letterSpacing: "0em"
    code:
        fontFamily: "'JetBrains Mono', ui-monospace, monospace"
        fontSize: "0.75rem"
        fontWeight: 700
        lineHeight: 1.5
        letterSpacing: "0em"
rounded:
    badge: "6px"
    button: "10px"
    callout: "12px"
    frame: "14px"
spacing:
    grid-unit: "32px"
    sm: "12px"
    md: "24px"
    lg: "40px"
    spread: "80px"
components:
    button-primary:
        backgroundColor: "{colors.brick-red}"
        textColor: "{colors.brick-paper}"
        rounded: "{rounded.button}"
        padding: "12px 20px"
    button-primary-hover:
        backgroundColor: "{colors.brick-red-hover}"
        textColor: "{colors.brick-paper}"
        rounded: "{rounded.button}"
        padding: "12px 20px"
    button-secondary:
        backgroundColor: "{colors.brick-paper}"
        textColor: "{colors.brick-ink}"
        rounded: "{rounded.button}"
        padding: "12px 20px"
    button-secondary-hover:
        backgroundColor: "{colors.brick-yellow-soft}"
        textColor: "{colors.brick-ink}"
        rounded: "{rounded.button}"
        padding: "12px 20px"
    callout-card:
        backgroundColor: "{colors.brick-paper}"
        textColor: "{colors.brick-ink}"
        rounded: "{rounded.callout}"
        padding: "16px"
    badge-1x:
        backgroundColor: "{colors.brick-plate}"
        textColor: "{colors.brick-ink}"
        rounded: "{rounded.badge}"
        padding: "2px 7px"
---

# Design System: Redirects Wizard Marketing

## Overview

**Creative North Star: "The Brick Build-Instruction Manual"**

Redirects Wizard's marketing surfaces treat a website migration like a precision step-by-step build booklet: every legacy URL, HTTP status code, and server redirect rule has an exact seat on the grid. Instead of soft SaaS gradients or abstract SEO promises, the system uses committed instruction-page sky blue, crisp 2px ink-black keylines, oversized step numerals (`01`–`05`), 1:1 call-out boxes, and real captured screenshots of the running application.

The marketing design system is scoped exclusively to `src/routes/(marketing)/` via `.brick-manual` in `src/routes/(marketing)/marketing.css`, leaving the logged-in app UI (`src/routes/(app)/`) completely untouched.

**Key Characteristics:**

- Sky-blue instruction-page ground ruled with a subtle 32px stud alignment grid.
- Crisp 2px ink-black keylines and zero soft drop shadows — tactile depth comes strictly from solid 3px–4px ink-black click-down bases.
- Real, unretouched retina screenshots of Redirects Wizard mounted inside keylined window frames and linked to 1:1 rule call-outs with dashed assembly arrows.
- Self-hosted variable `Noto Sans` for bold display numerals and UI paired with `JetBrains Mono` for HTTP codes, file names, and CLI commands.

## Colors

The palette pairs a committed instruction-page sky-blue ground with paper-white proof surfaces, high-contrast ink-black keylines, and functional signal colors for actions and HTTP status.

### Primary

- **Instruction Sky Blue** (`#b8e7f8`): Primary page ground across all marketing spreads, layered with a subtle 32px alignment grid.
- **Brick Red** (`#d4322d`, hover `#b82621`): Primary call-to-action buttons (`Check redirects free`, `Send message`) and 404 alert accents; paired with pure white text for AA contrast.

### Secondary

- **Build Yellow** (`#ffcd00`, soft `#fff6cc`): Active navigation tabs, selected `1:1 EXPORT FORMATS` row, `LIVE UI` / `COPY-READY` badges, and text `::selection` highlight.
- **Accent Blue** (`#1269b5`, hover `#0d5391`): Keyboard `:focus-visible` rings, inline links, and secondary interactive accents.
- **Verified Green** (`#0d7c5f`): HTTP 301 / addressed confirmation dots and nginx format badge.

### Neutral

- **Ink Black** (`#0b0c0e`): All 2px structural keylines, step numerals, primary headings, and tactile button bases.
- **Drafting Slate** (`#243138`): Body copy and secondary descriptions on sky-blue and white surfaces (≥7:1 contrast).
- **Paper White** (`#ffffff`): Screenshot mounts, `1:1` inventory boxes, form panels, and legal sheets.
- **Tinted Sky Sheet** (`#daf2f7`): Alternating spread bands, hero frame inset, and footer ground.
- **Plate Gray** (`#f2f2f1`): Window header bars, `1x` inventory chips, and code-panel toolbars.
- **Terminal Ink** (`#17191c`): Code blocks inside `1:1` rule call-outs and CLI spreads.

### Named Rules

**The Keyline-Over-Shadow Rule.** Never use blurred drop shadows or soft gray cards. Every surface separates from the sky-blue ground with a solid `2px solid #0b0c0e` keyline.

## Typography

**Display & UI Font:** `Noto Sans` (self-hosted variable font in `static/fonts/noto-sans-latin.woff2`, fallback `system-ui, sans-serif`)
**Code & Technical Font:** `JetBrains Mono` (self-hosted variable font in `static/fonts/jetbrains-mono-latin.woff2`, fallback `ui-monospace, monospace`)

**Character:** Heavy, unornamented geometric weight for oversized step numerals and crisp headlines, paired with strict tabular monospace for URLs, HTTP codes, server config files, and `1:1` / `1x` inventory labels.

### Hierarchy

- **Step Numeral** (`900`, `4.25rem` / `68px` desktop, `0.85` line-height, `-0.04em` tracking): Anchors numbered instruction spreads (`01`, `02`, `03`, `04`, `05`).
- **Display** (`800`, `2.85rem` desktop / `2.15rem` mobile, `1.06` line-height, `-0.025em` tracking): Primary page `<h1>` headlines.
- **Headline** (`800`, `1.875rem` desktop, `1.15` line-height, `-0.02em` tracking): Spread `<h2>` headings.
- **Body** (`500`, `1rem`–`1.05rem`, `1.6` line-height, max `52–65ch`): Direct, jargon-free migration copy.
- **Code & Labels** (`700`, `0.75rem`, `tabular-nums`): `1:1` call-out headers, `1x` chips, window titlebars, config snippets, and CLI commands.

### Named Rules

**The No-Eyebrow Rule.** Never place decorative uppercase kickers above headings. Oversized step numerals (`01`, `02`) carry sequence when the spread is a literal step; otherwise the heading speaks for itself.

## Layout

Marketing pages sit in a `max-w-[1280px]` centered container divided horizontally into full-bleed numbered spreads separated by `border-b-2 border-[#0b0c0e]`. Spreads alternate between primary sky blue (`#b8e7f8`) and soft sky (`#daf2f7/80`), using a 12-column desktop grid (`lg:grid-cols-12` with `min-w-0` on every column to prevent `<pre>` overflow on mobile). On mobile (`< 1024px`), spreads stack cleanly into single-column vertical sheets with a collapsible keylined navigation drawer.

## Elevation & Depth

This system uses zero blurred shadows. Depth is physical and mechanical: interactive buttons and primary proof windows sit on a crisp, zero-blur solid ink base (`0 3px 0 #0b0c0e` for buttons, `0 4px 0 #0b0c0e` for screenshot windows and `1:1` call-outs). Clicking a button depresses it `2px` (`translateY(2px)`) while shrinking its base to `1px`, mimicking a brick clicking flush onto a stud.

## Shapes

- **Frames & Screenshot Windows:** Crisp `14px` outer radius with `2px solid #0b0c0e` border.
- **Call-out Boxes:** `12px` radius with `2px solid #0b0c0e` border and `4px` solid ink base.
- **Buttons & Inputs:** `10px` radius with `2px solid #0b0c0e` border.
- **Inventory Chips (`1x`, `LIVE UI`, `COPY-READY`):** `6px` radius with `1.5px solid #0b0c0e` border.

## Components

### Buttons

- **Shape:** `10px` radius, `2px solid #0b0c0e` keyline, `0 3px 0 #0b0c0e` solid base.
- **Primary (`.brick-btn-red`):** Brick Red (`#d4322d`) fill, white bold text, hover `#b82621` with `-1px` lift; active `+2px` press.
- **Secondary (`.brick-btn-white`):** Paper White (`#ffffff`) fill, ink-black text, hover soft build yellow (`#fff6cc`).

### Screenshot Windows (`.brick-window`)

- **Structure:** Paper-white container (`14px` radius, `2px` black keyline, `4px` ink base) topped by a Plate Gray (`#f2f2f1`) title bar with three keylined status dots (red, yellow, green), monospace route title, and a `1:1` / `LIVE UI` badge. Always wraps a real captured app screenshot (`width="2880" height="1800"`).

### 1:1 Export Formats Inventory & Call-out

- **Structure:** Keylined white card (`1:1 EXPORT FORMATS`, `7 SUPPORTED`) with interactive tablist rows for Apache, nginx, Caddy, Netlify, Next.js, Astro, and CLI; active row fills solid Build Yellow (`#ffcd00`). Connected on desktop by a dashed SVG assembly arrow to the `1:1 <FORMAT> RULE` dark-code call-out box with one-click copy.

### Inputs (`.brick-input`)

- **Style:** `2px solid #0b0c0e`, `10px` radius, paper-white ground; focus shifts to `#fffef7` with a `3px solid #1269b5` outline.

### Navigation

- **Style:** Sticky sky-blue header with `border-b-2 border-[#0b0c0e]`, keylined white square logo container holding `static/favicon.svg`, active route highlighted in Build Yellow (`#ffcd00`) with a `2px` black border, and a keylined mobile drawer below `md`.

## Do's and Don'ts

### Do:

- **Do** showcase real, captured screenshots of the running Redirects Wizard app inside `.brick-window` frames with embedded provenance.
- **Do** keep all Brick Build Instructions styles scoped inside `.brick-manual` (`@layer components`) so Tailwind responsive utilities work and `(app)` routes stay untouched.
- **Do** pair color with explicit non-color text labels (`301`, `404`, `1x`, `LIVE UI`, `COPY-READY`).
- **Do** preserve `min-w-0` on every CSS Grid column containing `<pre>` code blocks so mobile viewports (`390px`) never overflow horizontally.

### Don't:

- **Don't** add blurred drop shadows, gradient text, glassmorphism, or decorative eyebrow kickers above headings.
- **Don't** replace real app screenshots with generic icon boxes or fabricated customer logos/testimonials.
- **Don't** leak `.brick-manual` styling into `src/routes/(app)/` (`dashboard` or `batch/[id]`).
