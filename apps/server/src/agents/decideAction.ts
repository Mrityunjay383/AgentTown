import type { AgentBrain } from "../types/brain.js";
import { proposeCancellingUntakeableJob } from "./jobChoice.js";
import { accumulateFood } from "./goals/accumulateFood.js";
import { maintainReputation } from "./goals/maintainReputation.js";
import { maximizeProfit } from "./goals/maximizeProfit.js";

// One shared brain for every agent: housekeeping first, then the agent's goal
// picks the action. There are no fixed roles.
export const decideAction: AgentBrain = (agent, world) => {
    const cancellation = proposeCancellingUntakeableJob(agent, world);

    if (cancellation) {
        return cancellation;
    }

    switch (agent.goal) {
        case "MAXIMIZE_PROFIT":
            return maximizeProfit(agent, world);
        case "MAINTAIN_REPUTATION":
            return maintainReputation(agent, world);
        case "ACCUMULATE_FOOD":
            return accumulateFood(agent, world);
    }
};
