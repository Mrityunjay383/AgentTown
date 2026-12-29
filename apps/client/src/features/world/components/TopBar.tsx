import type { ReactNode } from "react";
import { Building2, RefreshCw, SkipForward } from "lucide-react";
import { IconButton } from "../../../shared/components/IconButton";

type TopBarProps = {
    tick: number | undefined;
    isLoading: boolean;
    onRefresh: () => void;
    onAdvanceTick: () => void;
    actions: ReactNode;
};

export function TopBar({ tick, isLoading, onRefresh, onAdvanceTick, actions }: TopBarProps) {
    return (
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-800 bg-slate-900/60 px-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Building2 className="h-4 w-4 text-cyan-400" aria-hidden />
                AgentTown
            </div>

            {tick !== undefined && (
                <span className="whitespace-nowrap rounded-md border border-slate-800 px-2 py-0.5 font-mono text-xs text-slate-400">
                    Tick <span className="text-slate-100">{tick}</span>
                </span>
            )}

            <div className="flex-1" />

            <IconButton label="Refresh world" onClick={onRefresh} disabled={isLoading}>
                <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            </IconButton>

            {actions}

            <button
                type="button"
                onClick={onAdvanceTick}
                disabled={isLoading}
                aria-label="Advance tick"
                className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md bg-cyan-600 px-3 text-sm font-medium text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
                <SkipForward className="h-4 w-4" aria-hidden />
                <span className="hidden sm:inline">Advance tick</span>
            </button>
        </header>
    );
}
