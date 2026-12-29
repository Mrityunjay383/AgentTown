import { useState } from "react";
import type { DecisionRecord } from "../../../types/decision";
import { DecisionCard } from "./DecisionCard";
import { DecisionDetailsModal } from "./DecisionDetailsModal";

type DecisionHistoryProps = {
    history: DecisionRecord[];
    isLoading: boolean;
    error: string | null;
};

export function DecisionHistory({ history, isLoading, error }: DecisionHistoryProps) {
    const [selectedDecision, setSelectedDecision] = useState<DecisionRecord | null>(null);
    const newestFirst = [...history].reverse();

    return (
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Decision History</h2>
                <span className="text-sm text-slate-400">{history.length} decisions</span>
            </div>

            {isLoading && <p className="text-sm text-slate-400">Loading decision history...</p>}

            {error && <p className="text-sm text-red-400">{error}</p>}

            {!isLoading && !error && history.length === 0 && (
                <p className="text-sm text-slate-400">
                    No decisions yet. Advance a tick to see an agent's actions here.
                </p>
            )}

            {!isLoading && history.length > 0 && (
                <div className="h-[70vh] space-y-3 overflow-y-auto pr-2 [scrollbar-gutter:stable]">
                    {newestFirst.map((decision) => (
                        <DecisionCard
                            key={decision.id}
                            decision={decision}
                            onSelect={setSelectedDecision}
                        />
                    ))}
                </div>
            )}

            {selectedDecision && (
                <DecisionDetailsModal
                    decision={selectedDecision}
                    onClose={() => setSelectedDecision(null)}
                />
            )}
        </section>
    );
}
