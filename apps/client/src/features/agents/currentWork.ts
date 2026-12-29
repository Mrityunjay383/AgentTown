import type { Production, WorldState } from "../../types/world";

export type CurrentWork = {
    production: Production;
    employerName?: string;
};

export function findCurrentWork(world: WorldState, agentId: string): CurrentWork | undefined {
    const production = world.productions.find(
        (candidate) => candidate.status === "GROWING" && candidate.workerId === agentId,
    );

    if (!production) {
        return undefined;
    }

    const employer = world.agents.find((agent) => agent.id === production.ownerId);
    return { production, employerName: employer?.name };
}
