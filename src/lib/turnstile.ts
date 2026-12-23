export const TURNSTILE_SITEKEY = "0x4AAAAAAG-lhu-clsivEQZ8";
export const TURNSTILE_HEADER = "x-turnstile-token";

const TURNSTILE_SCRIPT_SRC =
    "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=__onTurnstileLoad&render=explicit";

let loadPromise: Promise<TurnstileApi> | null = null;

export function loadTurnstile(): Promise<TurnstileApi> {
    if (typeof window === "undefined") {
        return Promise.reject(new Error("Turnstile can only load in the browser."));
    }

    if (window.turnstile) {
        return Promise.resolve(window.turnstile);
    }

    if (loadPromise) {
        return loadPromise;
    }

    loadPromise = new Promise<TurnstileApi>((resolve, reject) => {
        window.__onTurnstileLoad = () => {
            delete window.__onTurnstileLoad;
            if (window.turnstile) {
                resolve(window.turnstile);
            } else {
                loadPromise = null;
                reject(new Error("Turnstile failed to initialize."));
            }
        };

        const script = document.createElement("script");
        script.src = TURNSTILE_SCRIPT_SRC;
        script.async = true;
        script.onerror = () => {
            delete window.__onTurnstileLoad;
            loadPromise = null;
            reject(new Error("Failed to load Turnstile script."));
        };
        document.head.appendChild(script);
    });

    return loadPromise;
}
