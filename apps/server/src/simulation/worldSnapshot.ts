import type { WorldState } from "../types/world.js";

export function createWorldSnapshot(world: WorldState): WorldState {
    return {
        tick: world.tick,
        agents: world.agents.map((agent) => ({
            ...agent,
            inventory: { ...agent.inventory },
        })),
        system: { ...world.system },
        productions: world.productions.map((production) => ({ ...production })),
        nextProductionId: world.nextProductionId,
        jobs: world.jobs.map((job) => ({ ...job })),
        nextJobId: world.nextJobId,
    };
}
