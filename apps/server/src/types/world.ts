export type AgentGoal =
    | "MAXIMIZE_PROFIT"
    | "MAINTAIN_REPUTATION"
    | "ACCUMULATE_FOOD";

export interface Inventory {
    food: number;
}

export interface Agent {
    id: string;
    name: string;
    goal: AgentGoal;

    cash: number;
    reputation: number;
    inventory: Inventory;
    land: number;
}

export interface SystemState {
    cash: number;
    food: number;
    land: number;
    buysFoodAt: number;
    sellsFoodAt: number;
    sellsLandAt: number;
}

export interface WorldState {
    tick: number;
    agents: Agent[];
    system: SystemState;
}
