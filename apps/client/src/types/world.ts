export type Agent = {
    id: string;
    name: string;
    goal: string;
    cash: number;
    reservedCash: number;
    reputation: number;
    inventory: {
        food: number;
    };
    land: number;
};

export type SystemState = {
    cash: number;
    food: number;
    land: number;
    buysFoodAt: number;
    sellsFoodAt: number;
    sellsLandAt: number;
};

export type Production = {
    id: string;
    ownerId: string;
    workerId: string;
    units: number;
    cost: number;
    foodYield: number;
    startTick: number;
    readyTick: number;
    status: "GROWING" | "HARVESTED";
    jobId: string | null;
};

export type JobOutcome = "PAID" | "REFUSED" | "UNAFFORDABLE";

export type Job = {
    id: string;
    ownerId: string;
    units: number;
    payment: number;
    postedTick: number;
    status: "OPEN" | "TAKEN" | "COMPLETED" | "CANCELLED";
    workerId: string | null;
    productionId: string | null;
    outcome: JobOutcome | null;
    completedTick: number | null;
};

export type WorldState = {
    tick: number;
    agents: Agent[];
    system: SystemState;
    productions: Production[];
    jobs: Job[];
};
