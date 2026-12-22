import type { ActionProposal } from "../types/action.js";
import type { Agent, AgentRole, WorldState } from "../types/world.js";
import { createTraderProposal } from "./trader.js";

// A brain turns what an agent can see into one proposed action.
// `self` and `world` are copies, so a brain can read them but
// cannot change the real world. Only the engine changes the world.
export type AgentBrain = (self: Agent, world: WorldState) => ActionProposal;

// Which brain each role uses. A role with no brain never acts.
export type BrainRegistry = Partial<Record<AgentRole, AgentBrain>>;

export const defaultBrains: BrainRegistry = {
    TRADER: createTraderProposal,
};
