import type { WorldState } from "../../../types/world";
import { findCurrentWork } from "../currentWork";
import { AgentCard } from "./AgentCard";

type AgentListProps = {
    world: WorldState;
};

export function AgentList({ world }: AgentListProps) {
    if (world.agents.length === 0) {
        return <p className="text-slate-400">This world has no agents.</p>;
    }

    return (
        <div className="h-[70vh] space-y-4 overflow-y-auto pr-2 [scrollbar-gutter:stable]">
            {world.agents.map((agent) => {
                const work = findCurrentWork(world, agent.id);

                return (
                    <AgentCard
                        key={agent.id}
                        agent={agent}
                        currentWork={work?.production}
                        employerName={work?.employerName}
                    />
                );
            })}
        </div>
    );
}
