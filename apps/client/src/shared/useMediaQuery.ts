import { useSyncExternalStore } from "react";

function matches(query: string): boolean {
    return typeof window.matchMedia === "function" && window.matchMedia(query).matches;
}

export function useMediaQuery(query: string): boolean {
    return useSyncExternalStore(
        (onChange) => {
            if (typeof window.matchMedia !== "function") return () => {};
            const media = window.matchMedia(query);
            media.addEventListener("change", onChange);
            return () => media.removeEventListener("change", onChange);
        },
        () => matches(query),
        () => false,
    );
}
