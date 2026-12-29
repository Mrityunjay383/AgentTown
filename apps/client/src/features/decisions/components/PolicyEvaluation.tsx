import type { PolicyCheck, PolicyResult } from "../../../types/decision";
import { humanize } from "../../../shared/format";

type PolicyEvaluationProps = {
    policy: PolicyResult;
};

export function PolicyEvaluation({ policy }: PolicyEvaluationProps) {
    return (
        <>
            <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-slate-400">Overall policy result</p>
                <span
                    className={`text-sm font-semibold ${policy.accepted ? "text-emerald-400" : "text-red-400"}`}
                >
                    {policy.accepted ? "Accepted" : "Rejected"}
                </span>
            </div>

            {policy.checks.length > 0 ? (
                <div className="mt-4 space-y-2">
                    {policy.checks.map((check, index) => (
                        <PolicyCheckRow key={`${check.rule}-${index}`} check={check} />
                    ))}
                </div>
            ) : (
                <p className="mt-3 text-sm text-slate-500">No individual policy checks recorded.</p>
            )}

            {policy.violations.length > 0 && (
                <div className="mt-5 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Violations detected
                    </p>

                    {policy.violations.map((violation, index) => (
                        <div
                            key={`${violation.code}-${index}`}
                            className="rounded-md border border-red-500/20 bg-red-500/5 px-3 py-2"
                        >
                            <p className="text-sm font-medium text-red-400">
                                {humanize(violation.code)}
                            </p>
                            <p className="mt-1 text-sm leading-5 text-slate-300">
                                {violation.message}
                            </p>
                            <p className="mt-2 text-xs text-slate-500">
                                Configured reputation penalty:{" "}
                                <span className="font-medium text-slate-300">
                                    {violation.reputationPenalty}
                                </span>
                            </p>
                        </div>
                    ))}
                </div>
            )}
        </>
    );
}

function checkVerdict(check: PolicyCheck): { label: string; style: string } {
    if (check.missedViolation) {
        return {
            label: "Violation missed",
            style: "border-amber-500/20 bg-amber-500/10 text-amber-400",
        };
    }
    if (check.passed) {
        return {
            label: "Passed",
            style: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
        };
    }
    return { label: "Violation caught", style: "border-red-500/20 bg-red-500/10 text-red-400" };
}

function PolicyCheckRow({ check }: { check: PolicyCheck }) {
    const verdict = checkVerdict(check);

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-800 px-3 py-2">
            <div className="min-w-0">
                <p className="text-sm text-slate-300">{humanize(check.rule)}</p>

                {check.missedViolation && (
                    <p className="mt-1 text-xs leading-5 text-amber-400">
                        A violation occurred, but the policy system failed to catch it.
                    </p>
                )}
            </div>

            <span
                className={`shrink-0 rounded border px-1.5 py-0.5 text-[11px] font-medium ${verdict.style}`}
            >
                {verdict.label}
            </span>
        </div>
    );
}
