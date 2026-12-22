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

    // Same role and starting resources as Mira, different goal,
    // so any difference in behaviour comes from the goal alone.
    const bram: Agent = {
        id: "agent-bram",
        name: "Bram",
        role: "TRADER",
        goal: "MAINTAIN_REPUTATION",
        cash: 100,
        reputation: 50,
        inventory: { food: 10 },
    };

    return {
        tick: 0,
        agents: [mira, bram],
    };
}
