export type Agent = {
    id: string;
    name: string;
    role: string;
    goal: string;
    cash: number;
    reputation: number;
    inventory: {
        food: number;
    };
};

export type SystemState = {
    cash: number;
    food: number;
    land: number;
    foodPrice: number;
};

export type WorldState = {
    tick: number;
    agents: Agent[];
    system: SystemState;
};
