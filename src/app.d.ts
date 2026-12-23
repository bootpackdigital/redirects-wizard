import type { Session, User } from "better-auth";

declare global {
    interface TurnstileRenderOptions {
        sitekey: string;
        action?: string;
        theme?: "light" | "dark" | "auto";
    }

    interface TurnstileApi {
        render(container: HTMLElement, options: TurnstileRenderOptions): string;
        reset(widgetId?: string): void;
        remove(widgetId?: string): void;
        getResponse(widgetId?: string): string | undefined;
    }

    interface Window {
        turnstile?: TurnstileApi;
        __onTurnstileLoad?: () => void;
    }

    namespace App {
        interface Locals {
            session: Session | null;
            user: User | null;
        }
    }
}

export {};
