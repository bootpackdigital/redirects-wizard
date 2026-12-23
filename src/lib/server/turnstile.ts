import { TURNSTILE_HOSTNAMES, TURNSTILE_SECRET } from "$app/env/private";

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const SITEVERIFY_TIMEOUT_MS = 10_000;
const MAX_TOKEN_LENGTH = 2048;

type VerifyTurnstileOptions = {
    token: unknown;
    expectedAction: string;
    remoteip?: string;
    fetch?: typeof globalThis.fetch;
};

type SiteverifyResponse = {
    success?: unknown;
    action?: unknown;
    hostname?: unknown;
};

function getExpectedHostnames(): Set<string> {
    return new Set(
        (TURNSTILE_HOSTNAMES ?? "")
            .split(",")
            .map((hostname) => hostname.trim())
            .filter(Boolean),
    );
}

export async function verifyTurnstileToken({
    token,
    expectedAction,
    remoteip,
    fetch: fetchFn = globalThis.fetch,
}: VerifyTurnstileOptions): Promise<boolean> {
    const secret = TURNSTILE_SECRET?.trim();
    const expectedHostnames = getExpectedHostnames();

    if (
        !secret ||
        typeof token !== "string" ||
        token.length === 0 ||
        token.length > MAX_TOKEN_LENGTH ||
        expectedHostnames.size === 0
    ) {
        return false;
    }

    const body = new URLSearchParams({
        secret,
        response: token,
    });
    if (remoteip) {
        body.set("remoteip", remoteip);
    }

    let result: SiteverifyResponse;
    try {
        const response = await fetchFn(SITEVERIFY_URL, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            signal: AbortSignal.timeout(SITEVERIFY_TIMEOUT_MS),
            body,
        });
        if (!response.ok) {
            return false;
        }
        result = (await response.json()) as SiteverifyResponse;
    } catch {
        // Network error, non-2xx, or non-JSON body from siteverify. Fail closed.
        return false;
    }

    return (
        result.success === true &&
        result.action === expectedAction &&
        typeof result.hostname === "string" &&
        expectedHostnames.has(result.hostname)
    );
}
