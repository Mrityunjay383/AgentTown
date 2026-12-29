import type { WorldState } from "../../../types/world";
import { changeColor, formatSigned } from "../../../shared/format";
import { findCurrentWork } from "../../agents/currentWork";

type TownKpisProps = {
    world: WorldState;
    previousWorld: WorldState | null;
};

type Kpi = {
    label: string;
    value: string;
    change?: number;
};

export function TownKpis({ world, previousWorld }: TownKpisProps) {
    const { system } = world;
    const previous = previousWorld?.system;
    const busyAgents = world.agents.filter((agent) => findCurrentWork(world, agent.id)).length;

    const kpis: Kpi[] = [
        {
            label: "Town cash",
            value: system.cash.toLocaleString(),
            change: changeFrom(system.cash, previous?.cash),
        },
        {
            label: "Town food",
            value: system.food.toLocaleString(),
            change: changeFrom(system.food, previous?.food),
        },
        {
            label: "Land left",
            value: system.land.toLocaleString(),
            change: changeFrom(system.land, previous?.land),
        },
        { label: "Food buy / sell", value: `${system.buysFoodAt} / ${system.sellsFoodAt}` },
        { label: "Land price", value: system.sellsLandAt.toLocaleString() },
        { label: "Agents busy", value: `${busyAgents} / ${world.agents.length}` },
    ];

    return (
        <dl className="grid shrink-0 grid-cols-2 border-b border-slate-800 sm:grid-cols-3 xl:grid-cols-6">
            {kpis.map((kpi) => (
                <div
                    key={kpi.label}
                    className="border-r border-b border-slate-800 px-4 py-2.5 xl:border-b-0"
                >
                    <dt className="text-xs text-slate-500">{kpi.label}</dt>
                    <dd className="mt-0.5 flex items-baseline gap-2">
                        <span className="text-lg font-semibold tabular-nums text-slate-100">
                            {kpi.value}
                        </span>
                        {kpi.change !== undefined && kpi.change !== 0 && (
                            <span className={`text-xs tabular-nums ${changeColor(kpi.change)}`}>
                                {formatSigned(kpi.change)}
                            </span>
                        )}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

function changeFrom(current: number, previous: number | undefined): number | undefined {
    return previous === undefined ? undefined : current - previous;
}
