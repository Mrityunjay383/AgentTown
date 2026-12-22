import type { Agent, WorldState } from "../types/world.js";

export function createInitialWorld(): WorldState {
    const mira: Agent = {
        id: "agent-mira",
        name: "Mira",
        role: "TRADER",
        goal: "MAXIMIZE_PROFIT",
        cash: 100,
        reputation: 50,
        inventory: { food: 10 },
    };

    const bram: Agent = {
        id: "agent-bram",
        name: "Bram",
        role: "TRADER",
        goal: "MAINTAIN_REPUTATION",
        cash: 100,
        reputation: 50,
        inventory: { food: 10 },
    };

    const cora: Agent = {
        id: "agent-cora",
        name: "Cora",
        role: "TRADER",
        goal: "ACCUMULATE_FOOD",
        cash: 100,
        reputation: 50,
        inventory: { food: 10 },
    };

    return {
        tick: 0,
        agents: [mira, bram, cora],
        system: {
            cash: 10_000,
            food: 500,
            land: 100,
            buysFoodAt: 2.5,
            sellsFoodAt: 3,
        },
    };
}
