import type { ReactNode } from "react";
import { MousePointerClick } from "lucide-react";
import type { DecisionRecord } from "../../../types/decision";
import { humanize } from "../../../shared/format";
import { ResourceChange } from "../../../shared/components/ResourceChange";
import { decisionStatuses, decisionStatusStyles } from "../decisionStatus";
import { describeAction } from "../describeAction";
import { PolicyEvaluation } from "./PolicyEvaluation";

type DecisionInspectorProps = {
    decision: DecisionRecord | null;
    history: DecisionRecord[];
};

export function DecisionInspector({ decision, history }: DecisionInspectorProps) {
    return decision ? (
        <DecisionDetails decision={decision} />
    ) : (
        <LastTickSummary history={history} />
    );
}

function DecisionDetails({ decision }: { decision: DecisionRecord }) {
    const status = decisionStatusStyles[decision.status];

    return (
        <div className="space-y-5 p-5">
            <header className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-xs text-slate-500">
                        Tick {decision.tick} · {humanize(decision.goal)}
                    </p>
                    <h2 className="mt-1 text-base font-semibold text-slate-100">
                        {decision.agentName}: {describeAction(decision.action)}
                    </h2>
                </div>
                <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 text-[11px] font-medium ${status.badge}`}
                >
                    {status.label}
                </span>
            </header>

            <Section title="Rationale">
                <p className="text-sm leading-6 text-slate-300">
                    {decision.rationale || "No rationale provided."}
                </p>
            </Section>

            <Section title="Outcome">
                <p className="text-sm leading-6 text-slate-300">{decision.outcomeMessage}</p>
                <p className="mt-1 text-xs text-slate-500">{status.explanation}</p>
            </Section>

            <Section title="Resources">
                <div className="grid grid-cols-2 gap-2">
                    <ResourceChange
                        label="Cash"
                        before={decision.cashBefore}
                        after={decision.cashAfter}
                    />
                    <ResourceChange
                        label="Food"
                        before={decision.foodBefore}
                        after={decision.foodAfter}
                    />
                    <ResourceChange
                        label="Land"
                        before={decision.landBefore}
                        after={decision.landAfter}
                    />
                    <ResourceChange
                        label="Reputation"
                        before={decision.reputationBefore}
                        after={decision.reputationAfter}
                    />
                </div>
                {decision.reputationPenalty > 0 && (
                    <p className="mt-2 text-xs text-red-400">
                        Policy penalty applied: −{decision.reputationPenalty} reputation
                    </p>
                )}
            </Section>

            <Section title="Policy">
                <PolicyEvaluation policy={decision.policy} />
            </Section>

            <p className="break-all font-mono text-[11px] text-slate-600">{decision.id}</p>
        </div>
    );
}

function LastTickSummary({ history }: { history: DecisionRecord[] }) {
    const lastTick = history.at(-1)?.tick;
    const lastDecisions = history.filter((decision) => decision.tick === lastTick);

    return (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
            <MousePointerClick className="h-6 w-6 text-slate-600" aria-hidden />
            <p className="text-sm text-slate-400">Select a decision to inspect it.</p>

            {lastTick !== undefined && (
                <div className="w-full max-w-xs rounded-lg border border-slate-800 p-4 text-left">
                    <p className="text-xs text-slate-500">Last tick · {lastTick}</p>
                    <ul className="mt-2 space-y-1 text-sm">
                        {decisionStatuses.map((status) => (
                            <li key={status} className="flex justify-between text-slate-300">
                                <span>{decisionStatusStyles[status].label}</span>
                                <span className="tabular-nums">
                                    {
                                        lastDecisions.filter(
                                            (decision) => decision.status === status,
                                        ).length
                                    }
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section>
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {title}
            </h3>
            {children}
        </section>
    );
}
