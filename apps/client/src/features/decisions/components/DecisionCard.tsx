import type { DecisionRecord } from "../../../types/decision";
import { humanize } from "../../../shared/format";
import { ResourceChange } from "../../../shared/components/ResourceChange";
import { decisionStatusStyles } from "../decisionStatus";

type DecisionCardProps = {
    decision: DecisionRecord;
    onSelect: (decision: DecisionRecord) => void;
};

export function DecisionCard({ decision, onSelect }: DecisionCardProps) {
    const status = decisionStatusStyles[decision.status];

    return (
        <article
            onClick={() => onSelect(decision)}
            className={`group relative cursor-pointer overflow-hidden rounded-xl border border-slate-800 bg-slate-950/70 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-900/90 hover:shadow-lg ${status.hoverBorder}`}
        >
            <div className={`absolute inset-y-3 left-0 w-1 rounded-r-full ${status.accent}`} />

            <div className="mb-4 flex items-center justify-between gap-3 pl-2">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-sm font-bold text-cyan-400">
                        {decision.agentName.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <h3 className="text-sm font-semibold text-slate-100">
                                {decision.agentName}
                            </h3>
                            <span className="text-xs text-slate-500">Tick {decision.tick}</span>
                        </div>

                        <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500">
                            {humanize(decision.action.type)}
                        </p>
                    </div>
                </div>

                <span
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-wide ${status.badge}`}
                >
                    {humanize(decision.status)}
                </span>
            </div>

            <div className="space-y-3">
                <LabelledText
                    label="Rationale"
                    text={decision.rationale || "No rationale provided."}
                />
                <LabelledText label="Outcome" text={decision.outcomeMessage} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-800 pt-3 sm:grid-cols-4">
                <ResourceChange
                    label="Reputation"
                    before={decision.reputationBefore}
                    after={decision.reputationAfter}
                />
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
            </div>
        </article>
    );
}

function LabelledText({ label, text }: { label: string; text: string }) {
    return (
        <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-1 text-sm text-slate-300">{text}</p>
        </div>
    );
}
