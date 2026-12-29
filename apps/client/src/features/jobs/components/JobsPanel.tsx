import type { Agent, Job, JobOutcome } from "../../../types/world";
import { openJobs } from "../unseenJobs";

const RECENT_LIMIT = 5;

const OUTCOME_LABEL: Record<JobOutcome, string> = {
    PAID: "paid",
    REFUSED: "refused",
    UNAFFORDABLE: "could not pay",
};

type JobsPanelProps = {
    jobs: Job[];
    agents: Agent[];
    newJobIds: ReadonlySet<string>;
};

export function JobsPanel({ jobs, agents, newJobIds }: JobsPanelProps) {
    const open = openJobs(jobs);
    const finished = jobs
        .filter((job) => job.status === "COMPLETED")
        .sort((a, b) => (b.completedTick ?? 0) - (a.completedTick ?? 0))
        .slice(0, RECENT_LIMIT);
    const nameOf = (agentId: string | null) =>
        agents.find((agent) => agent.id === agentId)?.name ?? agentId ?? "someone";

    return (
        <div className="w-80 text-sm">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
                <h2 className="font-semibold text-slate-100">Jobs</h2>
                <span className="text-xs text-slate-500">{open.length} open</span>
            </div>

            {open.length === 0 ? (
                <p className="px-4 py-4 text-slate-500">No open farm jobs.</p>
            ) : (
                <ul>
                    {open.map((job) => (
                        <li
                            key={job.id}
                            className="flex items-center justify-between gap-3 border-b border-slate-800/70 px-4 py-2"
                        >
                            <span className="flex items-center gap-2 text-slate-200">
                                {newJobIds.has(job.id) && (
                                    <span
                                        className="h-1.5 w-1.5 rounded-full bg-red-500"
                                        aria-label="new"
                                    />
                                )}
                                {nameOf(job.ownerId)} · farm {job.units} land
                            </span>
                            <span className="tabular-nums text-emerald-400">
                                {job.payment.toLocaleString()} cash
                            </span>
                        </li>
                    ))}
                </ul>
            )}

            {finished.length > 0 && (
                <>
                    <h3 className="border-b border-slate-800 bg-slate-950/40 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Recently finished
                    </h3>
                    <ul>
                        {finished.map((job) => (
                            <li
                                key={job.id}
                                className="flex items-center justify-between gap-3 border-b border-slate-800/70 px-4 py-2 last:border-b-0"
                            >
                                <span className="text-slate-400">
                                    {nameOf(job.ownerId)} → {nameOf(job.workerId)} · t
                                    {job.completedTick}
                                </span>
                                <span
                                    className={`tabular-nums ${job.outcome === "PAID" ? "text-emerald-400" : "text-red-400"}`}
                                >
                                    {OUTCOME_LABEL[job.outcome ?? "UNAFFORDABLE"]} {job.payment}
                                </span>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </div>
    );
}
