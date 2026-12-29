import type { Agent } from "../../../types/world";
import type { DecisionRecord, DecisionStatus } from "../../../types/decision";
import { decisionStatuses, decisionStatusStyles } from "../decisionStatus";
import { DecisionRow } from "./DecisionRow";

export type DecisionFilters = {
    agentId: string | null;
    status: DecisionStatus | null;
};

type DecisionFeedProps = {
    history: DecisionRecord[];
    agents: Agent[];
    filters: DecisionFilters;
    onFiltersChange: (filters: DecisionFilters) => void;
    selectedId: string | null;
    onSelect: (decision: DecisionRecord) => void;
    isLoading: boolean;
    error: string | null;
};

function groupByTickNewestFirst(decisions: DecisionRecord[]): [number, DecisionRecord[]][] {
    const groups = new Map<number, DecisionRecord[]>();

    for (const decision of [...decisions].reverse()) {
        groups.set(decision.tick, [...(groups.get(decision.tick) ?? []), decision]);
    }

    return [...groups.entries()];
}

export function DecisionFeed({
    history,
    agents,
    filters,
    onFiltersChange,
    selectedId,
    onSelect,
    isLoading,
    error,
}: DecisionFeedProps) {
    const visible = history.filter(
        (decision) =>
            (filters.agentId === null || decision.agentId === filters.agentId) &&
            (filters.status === null || decision.status === filters.status),
    );

    return (
        <section className="flex min-h-0 min-w-0 flex-col" aria-label="Decision feed">
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 px-4 py-2.5">
                <h2 className="mr-2 text-sm font-semibold text-slate-100">Decisions</h2>

                <FilterChip
                    label="All agents"
                    active={filters.agentId === null}
                    onClick={() => onFiltersChange({ ...filters, agentId: null })}
                />
                {agents.map((agent) => (
                    <FilterChip
                        key={agent.id}
                        label={agent.name}
                        active={filters.agentId === agent.id}
                        onClick={() => onFiltersChange({ ...filters, agentId: agent.id })}
                    />
                ))}

                <span className="mx-1 h-4 w-px bg-slate-800" aria-hidden />

                <FilterChip
                    label="Any status"
                    active={filters.status === null}
                    onClick={() => onFiltersChange({ ...filters, status: null })}
                />
                {decisionStatuses.map((status) => (
                    <FilterChip
                        key={status}
                        label={decisionStatusStyles[status].label}
                        active={filters.status === status}
                        onClick={() => onFiltersChange({ ...filters, status })}
                    />
                ))}

                <span className="ml-auto text-xs tabular-nums text-slate-500">
                    {visible.length} of {history.length}
                </span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
                {isLoading && <FeedMessage>Loading decisions…</FeedMessage>}
                {error && <FeedMessage tone="error">{error}</FeedMessage>}
                {!isLoading && !error && history.length === 0 && (
                    <FeedMessage>
                        No decisions yet. Advance a tick to watch the agents act.
                    </FeedMessage>
                )}
                {!isLoading && history.length > 0 && visible.length === 0 && (
                    <FeedMessage>No decisions match these filters.</FeedMessage>
                )}

                {groupByTickNewestFirst(visible).map(([tick, decisions]) => (
                    <div key={tick}>
                        <div className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/95 px-4 py-1 font-mono text-[11px] tracking-wider text-slate-500 backdrop-blur">
                            TICK {tick}
                        </div>
                        {decisions.map((decision) => (
                            <DecisionRow
                                key={decision.id}
                                decision={decision}
                                isSelected={decision.id === selectedId}
                                onSelect={onSelect}
                            />
                        ))}
                    </div>
                ))}
            </div>
        </section>
    );
}

function FilterChip({
    label,
    active,
    onClick,
}: {
    label: string;
    active: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={`rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
                active
                    ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
                    : "border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
            }`}
        >
            {label}
        </button>
    );
}

function FeedMessage({ children, tone = "muted" }: { children: string; tone?: "muted" | "error" }) {
    return (
        <p
            className={`px-4 py-10 text-center text-sm ${tone === "error" ? "text-red-400" : "text-slate-500"}`}
        >
            {children}
        </p>
    );
}
