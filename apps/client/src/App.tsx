import { AgentList } from "./features/agents/components/AgentList";
import { DecisionHistory } from "./features/decisions/components/DecisionHistory";
import { useDecisionHistory } from "./features/decisions/hooks/useDecisionHistory";
import { JobBoard } from "./features/jobs/components/JobBoard";
import { SystemCard } from "./features/town/components/SystemCard";
import { WorldHeader } from "./features/world/components/WorldHeader";
import { WorldToolbar } from "./features/world/components/WorldToolbar";
import { useWorld } from "./features/world/hooks/useWorld";

function App() {
    const { world, error, isLoading, refreshWorld, advanceTick } = useWorld();
    const {
        history,
        error: historyError,
        isLoading: isHistoryLoading,
        appendDecisions,
    } = useDecisionHistory();

    async function handleAdvanceTick() {
        const decisions = await advanceTick();
        appendDecisions(decisions);
    }

    return (
        <main className="min-h-screen bg-slate-950 px-4 py-6 text-slate-100 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1600px] space-y-8">
                <WorldHeader />

                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(340px,2fr)]">
                    <section className="min-w-0 space-y-6">
                        <WorldToolbar
                            tick={world?.tick}
                            isLoading={isLoading}
                            onRefresh={() => void refreshWorld()}
                            onAdvanceTick={() => void handleAdvanceTick()}
                        />

                        {error && (
                            <div className="rounded-xl border border-red-900 bg-red-950/40 p-4 text-sm text-red-300">
                                Failed to load world: {error}
                            </div>
                        )}

                        {isLoading && !world && (
                            <p className="animate-pulse text-slate-400">Loading world...</p>
                        )}

                        {world && (
                            <>
                                <SystemCard system={world.system} />
                                <JobBoard jobs={world.jobs} agents={world.agents} />
                                <AgentList world={world} />
                            </>
                        )}
                    </section>

                    <aside className="min-w-0 lg:sticky lg:top-6">
                        <DecisionHistory
                            history={history}
                            isLoading={isHistoryLoading}
                            error={historyError}
                        />
                    </aside>
                </div>
            </div>
        </main>
    );
}

export default App;
