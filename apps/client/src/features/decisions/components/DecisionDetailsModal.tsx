import type { KeyboardEvent, ReactNode } from "react";
import type { DecisionRecord } from "../../../types/decision";
import { humanize } from "../../../shared/format";
import { ResourceChange } from "../../../shared/components/ResourceChange";
import { decisionStatusStyles } from "../decisionStatus";
import { describeAction } from "../describeAction";
import { PolicyEvaluation } from "./PolicyEvaluation";

type DecisionDetailsModalProps = {
    decision: DecisionRecord;
    onClose: () => void;
};

export function DecisionDetailsModal({ decision, onClose }: DecisionDetailsModalProps) {
    const status = decisionStatusStyles[decision.status];
    const netReputationChange = decision.reputationAfter - decision.reputationBefore;

    function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        if (event.key === "Escape") {
            onClose();
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={onClose}
            onKeyDown={handleKeyDown}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="decision-modal-title"
                className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl sm:p-7"
                onClick={(event) => event.stopPropagation()}
            >
                <header className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-900/70 bg-cyan-950/50 text-lg font-bold text-cyan-400">
                            {decision.agentName.charAt(0).toUpperCase()}
                        </div>

                        <div className="min-w-0">
                            <p className="text-xs font-medium uppercase tracking-widest text-cyan-400">
                                Decision details · Tick {decision.tick}
                            </p>
                            <h2
                                id="decision-modal-title"
                                className="mt-1 text-2xl font-bold text-white"
                            >
                                {decision.agentName}
                            </h2>
                            <p className="mt-1 text-sm text-slate-400">{humanize(decision.goal)}</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close decision details"
                        className="shrink-0 rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                    >
                        ✕
                    </button>
                </header>

                <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${status.badge}`}
                        >
                            {humanize(decision.status)}
                        </span>
                        <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                            {humanize(decision.action.type)}
                        </span>
                    </div>

                    <p className="mt-4 text-base font-semibold leading-6 text-white">
                        {describeAction(decision.action)}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                        {decision.outcomeMessage}
                    </p>
                    <p className="mt-3 border-t border-slate-800 pt-3 text-xs text-slate-500">
                        {status.explanation}
                    </p>
                </div>

                <div className="mt-6 space-y-5">
                    <DetailSection title="Agent rationale">
                        <p className="text-sm leading-6 text-slate-300">
                            {decision.rationale || "No rationale provided."}
                        </p>
                    </DetailSection>

                    <DetailSection title="Policy evaluation">
                        <PolicyEvaluation policy={decision.policy} />
                    </DetailSection>

                    <DetailSection title="Resource changes">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <ResourceChange
                                boxed
                                label="Cash"
                                before={decision.cashBefore}
                                after={decision.cashAfter}
                            />
                            <ResourceChange
                                boxed
                                label="Food"
                                before={decision.foodBefore}
                                after={decision.foodAfter}
                            />
                            <ResourceChange
                                boxed
                                label="Land"
                                before={decision.landBefore}
                                after={decision.landAfter}
                            />
                            <ResourceChange
                                boxed
                                label="Reputation"
                                before={decision.reputationBefore}
                                after={decision.reputationAfter}
                            />
                        </div>
                    </DetailSection>

                    <DetailSection title="Reputation effects">
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-sm text-slate-400">Penalty actually applied</span>
                            <span
                                className={`text-sm font-semibold ${decision.reputationPenalty > 0 ? "text-red-400" : "text-slate-300"}`}
                            >
                                {decision.reputationPenalty}
                            </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-3">
                            <span className="text-sm text-slate-400">Net reputation change</span>
                            <span className="text-sm font-medium tabular-nums text-slate-200">
                                {netReputationChange}
                            </span>
                        </div>
                    </DetailSection>

                    <p className="break-all text-xs text-slate-600">Decision ID: {decision.id}</p>
                </div>
            </section>
        </div>
    );
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                {title}
            </h3>
            {children}
        </section>
    );
}
