import type { Handle } from "@sveltejs/kit/hooks";
import { SITE_HOST } from "#lib/seo.js";
import { verifyTurnstileToken } from "#lib/server/turnstile.js";
import { TURNSTILE_HEADER } from "#lib/turnstile.js";

export const handle: Handle = async ({ event, resolve }) => {
    if (event.url.pathname === "/health" || event.url.pathname === "/health/") {
        return resolve(event);
    }

    const { auth } = await import("#lib/auth.js");

    if (event.url.pathname.startsWith("/api/auth")) {
        if (
            event.request.method === "POST" &&
            (event.url.pathname === "/api/auth/sign-up/email" ||
                event.url.pathname === "/api/auth/sign-up/email/")
        ) {
            const verified = await verifyTurnstileToken({
                token: event.request.headers.get(TURNSTILE_HEADER),
                expectedAction: "signup",
                remoteip: event.getClientAddress(),
            });

            if (!verified) {
                return new Response(
                    JSON.stringify({
                        message: "Verification failed. Please try again.",
                    }),
                    {
                        status: 403,
                        headers: { "content-type": "application/json" },
                    },
                );
            }
        }

        return auth.handler(event.request);
    }

    const session = await auth.api.getSession({
        headers: event.request.headers,
    });

    event.locals.session = session?.session ?? null;
    event.locals.user = session?.user ?? null;

    const response = await resolve(event);
    if (event.url.hostname !== SITE_HOST) {
        response.headers.set("X-Robots-Tag", "noindex, nofollow");
    }

    return response;
};
