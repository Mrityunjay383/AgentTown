import type { WorldState } from "../../../types/world";
import { humanize } from "../../../shared/format";
import { findCurrentWork, type CurrentWork } from "../currentWork";

type AgentsTableProps = {
    world: WorldState;
    onSelectAgent: (agentId: string) => void;
};

function statusLabel(agentId: string, work: CurrentWork | undefined): string {
    if (!work) return "Available";
    return work.production.ownerId === agentId
        ? `Farming · t${work.production.readyTick}`
        : `Working for ${work.employerName ?? "another"} · t${work.production.readyTick}`;
}

function reputationColor(reputation: number): string {
    if (reputation >= 40) return "text-slate-200";
    if (reputation > 0) return "text-amber-400";
    return "text-red-400";
}

export function AgentsTable({ world, onSelectAgent }: AgentsTableProps) {
    return (
        <table className="w-full text-sm">
            <thead>
                <tr className="border-b border-slate-800 text-left text-xs text-slate-500">
                    <th className="px-4 py-2 font-medium">Agent</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                    <th className="px-4 py-2 text-right font-medium">Cash</th>
                    <th className="px-4 py-2 text-right font-medium">Food</th>
                    <th className="px-4 py-2 text-right font-medium">Land</th>
                    <th className="px-4 py-2 text-right font-medium">Rep</th>
                </tr>
            </thead>
            <tbody>
                {world.agents.map((agent) => {
                    const work = findCurrentWork(world, agent.id);
                    const available = agent.cash - agent.reservedCash;

                    return (
                        <tr
                            key={agent.id}
                            onClick={() => onSelectAgent(agent.id)}
                            className="cursor-pointer border-b border-slate-800/70 transition-colors last:border-b-0 hover:bg-slate-800/50"
                        >
                            <td className="px-4 py-2.5">
                                <button
                                    type="button"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        onSelectAgent(agent.id);
                                    }}
                                    className="flex items-center gap-2 text-left"
                                >
                                    <span className="flex h-6 w-6 items-center justify-center rounded bg-slate-800 text-xs text-slate-300">
                                        {agent.name.charAt(0).toUpperCase()}
                                    </span>
                                    <span>
                                        <span className="block font-medium text-slate-100">
                                            {agent.name}
                                        </span>
                                        <span className="block text-xs text-slate-500">
                                            {humanize(agent.goal).toLowerCase()}
                                        </span>
                                    </span>
                                </button>
                            </td>
                            <td
                                className={`px-4 py-2.5 text-xs ${work ? "text-amber-400" : "text-emerald-400"}`}
                            >
                                {statusLabel(agent.id, work)}
                            </td>
                            <td className="px-4 py-2.5 text-right tabular-nums text-slate-200">
                                {agent.cash.toLocaleString()}
                                {agent.reservedCash > 0 && (
                                    <span className="block text-[11px] text-slate-500">
                                        {available.toLocaleString()} free
                                    </span>
                                )}
                            </td>
                            <td className="px-4 py-2.5 text-right tabular-nums text-slate-200">
                                {agent.inventory.food.toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5 text-right tabular-nums text-slate-200">
                                {agent.land.toLocaleString()}
                            </td>
                            <td
                                className={`px-4 py-2.5 text-right tabular-nums ${reputationColor(agent.reputation)}`}
                            >
                                {agent.reputation}
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}
