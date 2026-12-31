// Applies pending Drizzle migrations on container boot, before the server
// (build/index.js) binds.
//
// This replaces `drizzle-kit migrate` in `start`. When Postgres is unreachable,
// drizzle-kit exits 1 without printing why, so a container that boots while the
// database is restarting or still starting crash-loops with nothing in the logs
// but `script "db:migrate" exited with code 1`. Other apps on the same Dokploy
// host have done exactly that for 20 to 75 minutes at a time.
//
// Here connection failures are retried for a bounded window with the real
// error logged, and any other failure (a bad migration) exits non-zero
// immediately so the server never starts against an outdated schema.
//
// Uses the same migrations folder (./drizzle, drizzle.config.ts `out`) and
// tracking table as drizzle-kit (drizzle.__drizzle_migrations), so
// `bun run db:migrate` locally and this script stay interchangeable.
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const MAX_WAIT_MS = 90_000;
const RETRY_DELAY_MS = 3_000;

// postgres.js error codes / Node socket errors that mean "database not up yet".
const TRANSIENT_CODES = new Set([
    "ECONNREFUSED",
    "ECONNRESET",
    "ENOTFOUND",
    "EAI_AGAIN",
    "ETIMEDOUT",
    "CONNECT_TIMEOUT",
    "CONNECTION_CLOSED",
    "CONNECTION_ENDED",
    "CONNECTION_DESTROYED",
    "EHOSTUNREACH",
    "ENETUNREACH",
    "EADDRNOTAVAIL",
    "EPIPE",
    "ECONNABORTED",
    "57P01", // admin_shutdown: Postgres is stopping (restart / image upgrade)
    "57P02", // crash_shutdown
    "57P03", // cannot_connect_now: the database system is starting up
    "53300", // too_many_connections
]);

// drizzle-orm wraps driver errors in DrizzleQueryError ("Failed query: ..."),
// which hides the code and message that say why; unwrap to the root cause.
function rootCause(err: unknown): unknown {
    let current = err;
    while (current instanceof Error && current.cause != null) current = current.cause;
    return current;
}

// Bun rejects a connect to a multi-address host (e.g. dual-stack DNS) with an
// AggregateError: empty message, per-address errors in `.errors`, and no
// `.code` when those errors disagree.
function subErrors(root: unknown): unknown[] | undefined {
    return root instanceof AggregateError && root.errors.length > 0 ? root.errors : undefined;
}

function describe(err: unknown): string {
    const root = rootCause(err);
    const subs = subErrors(root);
    if (subs && !(root as Error).message) return subs.map(describe).join("; ");
    if (root instanceof Error) {
        const { code, detail, hint } = root as { code?: unknown; detail?: unknown; hint?: unknown };
        let text = typeof code === "string" ? `${code}: ${root.message}` : root.message;
        if (typeof detail === "string" && detail) text += ` (detail: ${detail})`;
        if (typeof hint === "string" && hint) text += ` (hint: ${hint})`;
        return text;
    }
    return String(root);
}

// An AggregateError only bundles per-address connect attempts, before any
// Postgres traffic, so it can't hide a SQL or auth failure: retry if any
// address failed transiently. E.g. where IPv6 is disabled, `::1` fails with
// EAFNOSUPPORT while 127.0.0.1 is ECONNREFUSED because Postgres is starting.
function isTransient(err: unknown): boolean {
    const root = rootCause(err);
    const subs = subErrors(root);
    if (subs) return subs.some(isTransient);
    const code = (root as { code?: unknown } | null)?.code;
    return typeof code === "string" && TRANSIENT_CODES.has(code);
}

// The failing statement, from drizzle's DrizzleQueryError wrapper, for real
// migration failures. Skipped for connection, auth and missing-database
// errors (SQLSTATE classes 08 and 28, and 3D000): those surface on drizzle's
// first bootstrap query, so its text says nothing about the cause.
function failedQuery(err: unknown): string | undefined {
    const code = (rootCause(err) as { code?: unknown } | null)?.code;
    if (typeof code === "string" && (/^(08|28)/.test(code) || code === "3D000")) return undefined;
    const query = (err as { query?: unknown } | null)?.query;
    return typeof query === "string" && query ? query : undefined;
}

const url = process.env.DATABASE_URL;
if (!url) {
    console.error("[migrate] DATABASE_URL is not set");
    process.exit(1);
}

const deadline = Date.now() + MAX_WAIT_MS;

for (let attempt = 1; ; attempt++) {
    // backoff: postgres.js retries CONNECTION_CLOSED and 53300 itself, with a
    // backoff of up to 20s that only checks connect_timeout after it wakes; a
    // fixed 1s keeps each attempt (and the last) within the window, logged here.
    // onnotice: silence "schema drizzle already exists, skipping" NOTICE dumps.
    // Keep the last attempt from running past the overall deadline.
    const connectTimeout = Math.max(1, Math.min(10, Math.ceil((deadline - Date.now()) / 1000)));
    const client = postgres(url, {
        max: 1,
        connect_timeout: connectTimeout,
        backoff: 1,
        onnotice: () => {},
    });
    try {
        await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
        console.log("[migrate] migrations applied");
        // Migrations are committed; don't let a stalled socket close block boot.
        await client.end({ timeout: 5 }).catch(() => {});
        process.exit(0);
    } catch (err) {
        await client.end({ timeout: 1 }).catch(() => {});
        if (isTransient(err) && Date.now() + RETRY_DELAY_MS < deadline) {
            console.warn(
                `[migrate] database not reachable (attempt ${attempt}): ${describe(err)}; retrying in ${RETRY_DELAY_MS / 1000}s`,
            );
            await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
            continue;
        }
        if (isTransient(err)) {
            console.error(
                `[migrate] failed: database still not reachable after ${attempt} attempts: ${describe(err)}`,
            );
            process.exit(1);
        }
        console.error(`[migrate] failed: ${describe(err)}`);
        const query = failedQuery(err);
        if (query) console.error(`[migrate] failing statement:\n${query}`);
        process.exit(1);
    }
}
