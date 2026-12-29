type WorldToolbarProps = {
    tick: number | undefined;
    isLoading: boolean;
    onRefresh: () => void;
    onAdvanceTick: () => void;
};

export function WorldToolbar({ tick, isLoading, onRefresh, onAdvanceTick }: WorldToolbarProps) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
                <h2 className="text-xl font-semibold">World Overview</h2>
                <p className="mt-1 text-sm text-slate-400">
                    Monitor agents and control the simulation.
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                {tick !== undefined && (
                    <div className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2">
                        <span className="text-sm text-slate-400">Tick </span>
                        <span className="font-mono font-semibold text-cyan-400">{tick}</span>
                    </div>
                )}

                <button
                    type="button"
                    onClick={onRefresh}
                    disabled={isLoading}
                    className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-500 hover:text-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isLoading ? "Refreshing..." : "Refresh"}
                </button>

                <button
                    type="button"
                    onClick={onAdvanceTick}
                    disabled={isLoading}
                    className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isLoading ? "Advancing..." : "Advance Tick"}
                </button>
            </div>
        </div>
    );
}
