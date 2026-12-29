import { useState } from "react";
import type { DecisionRecord } from "./types/decision";
import { useMediaQuery } from "./shared/useMediaQuery";
import { AgentsDialog } from "./features/agents/components/AgentsDialog";
import { DecisionFeed, type DecisionFilters } from "./features/decisions/components/DecisionFeed";
import { DecisionInspector } from "./features/decisions/components/DecisionInspector";
import { InspectorSheet } from "./features/decisions/components/InspectorSheet";
import { useDecisionHistory } from "./features/decisions/hooks/useDecisionHistory";
import { JobsBell } from "./features/jobs/components/JobsBell";
import { TownKpis } from "./features/town/components/TownKpis";
import { TopBar } from "./features/world/components/TopBar";
import { useWorld } from "./features/world/hooks/useWorld";

const NO_FILTERS: DecisionFilters = { agentId: null, status: null };

function App() {
    const { world, previousWorld, error, isLoading, refreshWorld, advanceTick } = useWorld();
    const {
        history,
        error: historyError,
        isLoading: isHistoryLoading,
        appendDecisions,
    } = useDecisionHistory();
    const [filters, setFilters] = useState<DecisionFilters>(NO_FILTERS);
    const [selected, setSelected] = useState<DecisionRecord | null>(null);
    const isWide = useMediaQuery("(min-width: 1024px)");

    function changeFilters(next: DecisionFilters) {
        setFilters(next);
        setSelected(null);
    }

    async function handleAdvanceTick() {
        appendDecisions(await advanceTick());
    }

    return (
        <div className="flex h-screen flex-col bg-slate-950 text-slate-100">
            <TopBar
                tick={world?.tick}
                isLoading={isLoading}
                onRefresh={() => void refreshWorld()}
                onAdvanceTick={() => void handleAdvanceTick()}
                actions={
                    world && (
                        <>
                            <AgentsDialog
                                world={world}
                                onSelectAgent={(agentId) => changeFilters({ ...filters, agentId })}
                            />
                            <JobsBell jobs={world.jobs} agents={world.agents} />
                        </>
                    )
                }
            />

            {error && (
                <div className="border-b border-red-900/60 bg-red-950/40 px-4 py-2 text-sm text-red-300">
                    Failed to load world: {error}
                </div>
            )}

            {world && <TownKpis world={world} previousWorld={previousWorld} />}

            <main className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,3fr)_minmax(22rem,2fr)]">
                <DecisionFeed
                    history={history}
                    agents={world?.agents ?? []}
                    filters={filters}
                    onFiltersChange={changeFilters}
                    selectedId={selected?.id ?? null}
                    onSelect={setSelected}
                    isLoading={isHistoryLoading}
                    error={historyError}
                />

                {isWide ? (
                    <aside
                        className="min-h-0 overflow-y-auto border-l border-slate-800 bg-slate-900/30"
                        aria-label="Decision inspector"
                    >
                        <DecisionInspector decision={selected} history={history} />
                    </aside>
                ) : (
                    <InspectorSheet
                        decision={selected}
                        history={history}
                        onClose={() => setSelected(null)}
                    />
                )}
            </main>
        </div>
    );
}

export default App;
