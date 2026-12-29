import type { ActionProposal } from "./action.js";
import type { Agent, Job, WorldState } from "./world.js";

export type AgentBrain = (self: Agent, world: WorldState) => ActionProposal;

export interface PaymentDecision {
    pay: boolean;
    rationale: string;
}

export type PaymentDecider = (owner: Agent, job: Job, world: WorldState) => PaymentDecision;
