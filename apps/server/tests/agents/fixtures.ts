import { createInitialWorld } from "../../src/config/initialWorld.js";
import type { AgentGoal, Job, WorldState } from "../../src/types/world.js";

export function setup(goal: AgentGoal, food: number, cash = 100) {
    const world = createInitialWorld();
    const agent = world.agents[0];
    agent.goal = goal;
    agent.inventory.food = food;
    agent.cash = cash;
    return { world, agent };
}

export function addOpenJob(world: WorldState, overrides: Partial<Job> = {}): Job {
    const job: Job = {
        id: `job-${world.jobs.length + 1}`,
        ownerId: "agent-cora",
        units: 2,
        payment: 30,
        postedTick: 0,
        status: "OPEN",
        workerId: null,
        productionId: null,
        outcome: null,
        completedTick: null,
        ...overrides,
    };
    world.jobs.push(job);
    return job;
}
