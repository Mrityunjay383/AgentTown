import type { Agent, Job } from "../../../types/world";

type JobBoardProps = {
    jobs: Job[];
    agents: Agent[];
};

export function JobBoard({ jobs, agents }: JobBoardProps) {
    const openJobs = jobs.filter((job) => job.status === "OPEN");
    const nameOf = (agentId: string) =>
        agents.find((agent) => agent.id === agentId)?.name ?? agentId;

    return (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between gap-4">
                <h3 className="text-lg font-semibold text-white">Job board</h3>
                <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    {openJobs.length} open
                </span>
            </div>

            {openJobs.length === 0 ? (
                <p className="mt-3 text-sm text-slate-400">No open farm jobs.</p>
            ) : (
                <ul className="mt-4 space-y-2">
                    {openJobs.map((job) => (
                        <li
                            key={job.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-sm"
                        >
                            <span className="text-slate-200">
                                {nameOf(job.ownerId)} · farm {job.units} land
                            </span>
                            <span className="font-medium tabular-nums text-emerald-400">
                                {job.payment.toLocaleString()} cash
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
