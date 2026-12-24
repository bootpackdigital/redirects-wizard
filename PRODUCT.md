# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Web agencies and web developers handling client site migrations (platform moves, domain changes, redesigns, CMS swaps) who need to ensure every legacy URL lands on the right destination before launch.

## Product Purpose

Redirects Wizard replaces brittle redirect spreadsheets by letting developers verify every old URL against a dev, staging, or live site in batches, inspect status codes and redirect chains, set redirect targets, and export clean, production-ready redirect rules before go-live. Success means walking into launch day with 100% verified redirect coverage and zero SEO-breaking 404s.

## Positioning

Purpose-built end-to-end redirect verification and rule generation in one free tool — combining a visual batch dashboard (with automatic site thumbnails), live HTTP redirect-chain checking, copy-paste rule exports for 6 stacks (Apache `.htaccess`, nginx, Caddy, Netlify, Next.js, and Astro), and a first-class CLI (`scripts/redirects.ts`) for scripting and AI agents.

## Operating Context

- Used during pre-launch QA and post-launch verification of client site migrations.
- Developers work across staging/dev URLs, lists of legacy production URLs, server configs (`.htaccess`, `nginx.conf`, `Caddyfile`, `_redirects`, `next.config`, `astro.config`), and terminal/AI-agent workflows via the CLI.
- Web app built with SvelteKit, Tailwind CSS v4, shadcn-svelte, Postgres, Drizzle ORM, better-auth, and Playwright (for batch site thumbnails).

## Capabilities and Constraints

- **Free to use** (no credit card required).
- **Web app features:**
    - Organize migrations into batches by base URL (dev, staging, or live) with automatic Playwright-captured site thumbnails (and on-demand refresh/upload).
    - Bulk-add legacy production URLs, follow each URL to record HTTP status codes and full redirect chains, flag unresolved/untargeted URLs, and recheck individual or all unresolved URLs.
    - Filter addressed vs. pending URLs, search and sort batches by recency, name, or work remaining, and track progress per batch.
    - Export verified redirect rules in 6 formats: Apache (`.htaccess`), nginx, Caddy, Netlify, Next.js, and Astro.
- **CLI (`scripts/redirects.ts`):** Exposes batch creation, bulk URL ingestion (stdin), filtering (`--filter unresolved` / `untargeted`), target setting, rule export (`--format nginx`, etc.), rechecking, and `--json` output for scripting and AI agents.
- **Marketing routes in scope:** `/`, `/features`, `/contact` (Cloudflare Turnstile form), `/privacy`, `/terms`, plus shared marketing header/footer in `src/routes/(marketing)/+layout.svelte`.
- **Out of scope:** Logged-in app UI (`src/routes/(app)/`) stays untouched.

## Brand Commitments

- Logo mark: red (`#d4322d`) line-drawn wizard hat whose crown curves into a redirect arrow, above a flat brim (`static/favicon.svg`). Keep it single-color and simple.
- Product name: Redirects Wizard (`redirectswizard.com`, contact `hello@redirectswizard.com`).
- Open to a fresh visual world for the marketing pages.

## Evidence on Hand

- Real running SvelteKit application in this repository; fresh screenshots of the actual app (dashboard batches, batch URL checking/chains, redirect rule export dialog) will be captured locally with realistic sample migration batches.
- Real CLI commands and output formats documented in `README.md` and `scripts/redirects.ts`.
- Do not fabricate customer logos, testimonials, user counts, or uptime/performance benchmarks.

## Product Principles

1. **Proof over promises:** Show the actual interface, real HTTP status codes, and copy-pasteable server rules rather than abstract SEO claims.
2. **Zero-surprise launch confidence:** Make unresolved URLs, chains, and coverage progress unmistakably clear.
3. **Meet developers in both browser and terminal:** Treat the visual batch workflow and the CLI as first-class companions.
4. **Honest, direct utility:** Free, focused on doing one migration job thoroughly without bloat or invented claims.
