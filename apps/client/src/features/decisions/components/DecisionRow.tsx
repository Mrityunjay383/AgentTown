import type { DecisionRecord } from "../../../types/decision";
import { changeColor, formatSigned } from "../../../shared/format";
import { decisionStatusStyles } from "../decisionStatus";
import { describeAction } from "../describeAction";
import { primaryChange } from "../primaryChange";

type DecisionRowProps = {
    decision: DecisionRecord;
    isSelected: boolean;
    onSelect: (decision: DecisionRecord) => void;
};

export function DecisionRow({ decision, isSelected, onSelect }: DecisionRowProps) {
    const status = decisionStatusStyles[decision.status];
    const change = primaryChange(decision);

    return (
        <button
            type="button"
            onClick={() => onSelect(decision)}
            aria-pressed={isSelected}
            className={`grid w-full grid-cols-[6.5rem_minmax(0,1fr)_5.5rem_5rem] items-center gap-3 border-b border-slate-800/70 px-4 py-2 text-left text-sm transition-colors ${
                isSelected
                    ? "bg-cyan-500/10 shadow-[inset_2px_0_0_var(--color-cyan-400)]"
                    : "hover:bg-slate-900"
            }`}
        >
            <span className="flex min-w-0 items-center gap-2 font-medium text-slate-200">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-800 text-[10px] text-slate-300">
                    {decision.agentName.charAt(0).toUpperCase()}
                </span>
                <span className="truncate">{decision.agentName}</span>
            </span>

            <span className="truncate text-slate-400">{describeAction(decision.action)}</span>

            <span
                className={`justify-self-start rounded border px-1.5 py-0.5 text-[11px] font-medium ${status.badge}`}
            >
                {status.label}
            </span>

            <span
                className={`text-right font-mono text-xs tabular-nums ${change ? changeColor(change.amount) : "text-slate-600"}`}
            >
                {change ? `${formatSigned(change.amount)} ${change.unit}` : "—"}
            </span>
        </button>
    );
}
