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
// Don't start an attempt with less time than this left: too short to report
// the real error (connectWithin() would just time out), and unlikely to help.
const MIN_ATTEMPT_MS = 3_000;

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
    "08001", // sqlclient_unable_to_establish_sqlconnection, e.g. from a pooler
    "08006", // connection_failure, e.g. a pooler whose Postgres is restarting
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
// migration failures: only errors Postgres itself returned, and not
// connection, auth or missing-database ones (SQLSTATE classes 08 and 28, and
// 3D000). Those, and postgres.js's own TLS, socket and handshake errors,
// surface on drizzle's first bootstrap query, which says nothing about the cause.
function failedQuery(err: unknown): string | undefined {
    const root = rootCause(err);
    if (!(root instanceof postgres.PostgresError)) return undefined;
    if (/^(08|28)/.test(root.code) || root.code === "3D000") return undefined;
    const query = (err as { query?: unknown } | null)?.query;
    return typeof query === "string" && query ? query : undefined;
}

// Open the connection, giving up after `seconds`. postgres.js's own
// connect_timeout can't bound this: on CONNECTION_CLOSED and 53300 it keeps
// reconnecting until connect_timeout has passed since the first failure, and
// the last connect it starts can run a full connect_timeout more. A timeout
// here is CONNECT_TIMEOUT, so it retries like postgres.js's own. The migration
// then reuses this connection (max: 1), with no timer on the migrations.
async function connectWithin(client: postgres.Sql, seconds: number): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(
            () =>
                reject(
                    Object.assign(new Error(`no connection within ${seconds}s`), {
                        code: "CONNECT_TIMEOUT",
                    }),
                ),
            seconds * 1000,
        );
    });
    try {
        await Promise.race([client`select 1`, timeout]);
    } finally {
        clearTimeout(timer);
    }
}

const url = process.env.DATABASE_URL;
if (!url) {
    console.error("[migrate] DATABASE_URL is not set");
    process.exit(1);
}

const deadline = Date.now() + MAX_WAIT_MS;

for (let attempt = 1; ; attempt++) {
    // backoff: postgres.js retries CONNECTION_CLOSED and 53300 itself, with a
    // backoff of up to 20s; a fixed 1s keeps those retries quick. connectWithin()
    // below bounds the whole connect, so the last attempt stays in the window.
    // connect_timeout is 2s shorter than that bound, so a connect that fails
    // outright (e.g. 53300) reports its real error before our timer fires.
    // onnotice: silence "schema drizzle already exists, skipping" NOTICE dumps.
    const connectTimeout = Math.max(1, Math.min(10, Math.ceil((deadline - Date.now()) / 1000)));
    const client = postgres(url, {
        max: 1,
        connect_timeout: Math.max(1, connectTimeout - 2),
        backoff: 1,
        onnotice: () => {},
    });
    try {
        await connectWithin(client, connectTimeout);
        await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
        console.log("[migrate] migrations applied");
        // Migrations are committed; don't let a stalled socket close block boot.
        await client.end({ timeout: 5 }).catch(() => {});
        process.exit(0);
    } catch (err) {
        await client.end({ timeout: 1 }).catch(() => {});
        if (isTransient(err) && Date.now() + RETRY_DELAY_MS + MIN_ATTEMPT_MS < deadline) {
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
