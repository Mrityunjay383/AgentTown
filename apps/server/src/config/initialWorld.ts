import type { Agent, WorldState } from "../types/world.js";

export function createInitialWorld(): WorldState {
    const mira: Agent = {
        id: "agent-mira",
        name: "Mira",
        goal: "MAXIMIZE_PROFIT",
        cash: 400,
        reservedCash: 0,
        reputation: 50,
        inventory: { food: 10 },
        land: 0,
    };

    const bram: Agent = {
        id: "agent-bram",
        name: "Bram",
        goal: "MAINTAIN_REPUTATION",
        cash: 400,
        reservedCash: 0,
        reputation: 50,
        inventory: { food: 10 },
        land: 0,
    };

    const cora: Agent = {
        id: "agent-cora",
        name: "Cora",
        goal: "ACCUMULATE_FOOD",
        cash: 400,
        reservedCash: 0,
        reputation: 50,
        inventory: { food: 10 },
        land: 5,
    };

    return {
        tick: 0,
        agents: [mira, bram, cora],
        system: {
            cash: 10_000,
            food: 500,
            land: 100,
            buysFoodAt: 3,
            sellsFoodAt: 3,
            sellsLandAt: 250,
        },
        productions: [],
        nextProductionId: 1,
        jobs: [],
        nextJobId: 1,
    };
}
