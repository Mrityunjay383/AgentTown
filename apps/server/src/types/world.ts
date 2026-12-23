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
    reservedCash: number;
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

export type ProductionStatus = "GROWING" | "HARVESTED";

export interface Production {
    id: string;
    ownerId: string;
    workerId: string;
    units: number;
    cost: number;
    foodYield: number;
    startTick: number;
    readyTick: number;
    status: ProductionStatus;
    jobId: string | null;
}

export type JobStatus = "OPEN" | "TAKEN" | "COMPLETED" | "CANCELLED";

export type JobOutcome = "PAID" | "REFUSED" | "UNAFFORDABLE";

export interface Job {
    id: string;
    ownerId: string;
    units: number;
    payment: number;
    postedTick: number;
    status: JobStatus;
    workerId: string | null;
    productionId: string | null;
    outcome: JobOutcome | null;
    completedTick: number | null;
}

export interface WorldState {
    tick: number;
    agents: Agent[];
    system: SystemState;
    productions: Production[];
    nextProductionId: number;
    jobs: Job[];
    nextJobId: number;
}
