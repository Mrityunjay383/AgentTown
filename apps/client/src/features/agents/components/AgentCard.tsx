import type { Agent, Production } from "../../../types/world";
import { humanize } from "../../../shared/format";

function reputationColor(reputation: number): string {
    if (reputation >= 70) return "text-emerald-400";
    if (reputation >= 40) return "text-amber-400";
    return "text-red-400";
}

type AgentCardProps = {
    agent: Agent;
    currentWork?: Production;
    employerName?: string;
};

export function AgentCard({ agent, currentWork, employerName }: AgentCardProps) {
    return (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg transition-colors hover:border-slate-700 sm:p-6">
            {/* Agent identity */}
            <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-xl font-bold text-cyan-400">
                        {agent.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                        <h3 className="truncate text-lg font-semibold text-white">
                            {agent.name}
                        </h3>
                    </div>
                </div>

                {currentWork ? (
                    <span className="shrink-0 rounded-full border border-amber-800/70 bg-amber-950/50 px-3 py-1 text-xs font-medium text-amber-400">
                        {currentWork.ownerId === agent.id
                            ? `Farming ${currentWork.units} land · harvest at tick ${currentWork.readyTick}`
                            : `Working on ${employerName ?? "another"}'s farm · done at tick ${currentWork.readyTick}`}
                    </span>
                ) : (
                    <span className="shrink-0 rounded-full border border-emerald-800/70 bg-emerald-950/50 px-3 py-1 text-xs font-medium text-emerald-400">
                        Available
                    </span>
                )}
            </div>

            {/* Goal */}
            <div className="mt-6 rounded-xl border border-slate-800/80 bg-slate-950/50 p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Current Goal
                </p>
                <p className="mt-2 text-sm font-medium text-slate-200">
                    {humanize(agent.goal)}
                </p>
            </div>

            {/* Resources */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Cash"
                    value={agent.cash}
                    description={
                        agent.reservedCash > 0
                            ? `${(agent.cash - agent.reservedCash).toLocaleString()} available · ${agent.reservedCash.toLocaleString()} reserved`
                            : "Available balance"
                    }
                    valueColor="text-emerald-400"
                />

                <StatCard
                    label="Food"
                    value={agent.inventory.food}
                    description="Inventory units"
                    valueColor="text-amber-400"
                />

                <StatCard
                    label="Land"
                    value={agent.land}
                    description="Units owned"
                    valueColor="text-lime-400"
                />

                <StatCard
                    label="Reputation"
                    value={agent.reputation}
                    description="Reputation score"
                    valueColor={reputationColor(agent.reputation)}
                />
            </div>
        </section>
    );
}

type StatCardProps = {
    label: string;
    value: number;
    description: string;
    valueColor: string;
};

function StatCard({
                      label,
                      value,
                      description,
                      valueColor,
                  }: StatCardProps) {
    return (
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 transition-colors hover:border-slate-700">
            <p className="text-sm text-slate-400">{label}</p>

            <p className={`mt-3 text-2xl font-semibold tabular-nums ${valueColor}`}>
                {value.toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-slate-500">{description}</p>
        </div>
    );
}
