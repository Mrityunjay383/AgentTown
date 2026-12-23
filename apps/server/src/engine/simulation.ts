import type { ActionProposal } from "../types/action.js";
import type { DecisionRecord } from "../types/decision.js";
import type { Production, WorldState } from "../types/world.js";
import { createWorldSnapshot } from "./worldSnapshot.js";
import { processAction } from "./actionProcessor.js";
import { DecisionHistory } from "./decisionHistory.js";
import { decideAction, type AgentBrain } from "../agents/brain.js";
import { harvestReadyProductions, isBusy } from "./farming.js";

export interface TickResult {
    world: WorldState;
    decisions: DecisionRecord[];
    harvests: Production[];
}

function byPriority(reputationOf: Map<string, number>) {
    return (a: ActionProposal, b: ActionProposal): number => {
        const reputationDifference =
            (reputationOf.get(b.action.agentId) ?? 0) -
            (reputationOf.get(a.action.agentId) ?? 0);

        if (reputationDifference !== 0) {
            return reputationDifference;
        }

        const left = a.action.agentId;
        const right = b.action.agentId;
        return left < right ? -1 : left > right ? 1 : 0;
    };
}

export class Simulation {
    private readonly history = new DecisionHistory();

    constructor(
        private readonly world: WorldState,
        private readonly random: () => number = Math.random,
        private readonly brain: AgentBrain = decideAction,
    ) {}

    // One full multi-agent tick:
    //   1. Begin: advance the clock and harvest finished crops.
    //   2. Observe: take one snapshot of the world.
    //   3. Decide: every agent who is not busy proposes an action
    //      from that same snapshot.
    //   4. Resolve: the engine applies the proposals in a fixed order.
    runTick(): TickResult {
        const harvests = this.beginTick();
        const observation = createWorldSnapshot(this.world);
        const proposals: ActionProposal[] = [];

        for (const agent of observation.agents) {
            if (isBusy(observation, agent.id)) {
                continue;
            }

            proposals.push(this.brain(agent, observation));
        }

        return this.resolve(proposals, harvests);
    }

    advanceTick(proposals: ActionProposal[] = []): TickResult {
        const harvests = this.beginTick();
        return this.resolve(proposals, harvests);
    }

    private beginTick(): Production[] {
        this.world.tick += 1;
        return harvestReadyProductions(this.world);
    }

    private resolve(proposals: ActionProposal[], harvests: Production[]): TickResult {
        const reputationOf = new Map(
            this.world.agents.map((agent) => [agent.id, agent.reputation]),
        );

        const decisions = [...proposals].sort(byPriority(reputationOf)).map((proposal) => {
            const outcome = processAction(
                this.world,
                proposal.action,
                this.random,
                proposal.rationale,
            );
            this.history.add(outcome.record);
            return outcome.record;
        });

        return {
            world: createWorldSnapshot(this.world),
            decisions,
            harvests,
        };
    }

    getHistory(): DecisionRecord[] {
        return this.history.getAll();
    }

    getAgentHistory(agentId: string): DecisionRecord[] {
        return this.history.getByAgent(agentId);
    }

    getWorld(): WorldState {
        return createWorldSnapshot(this.world);
    }

    getCurrentTick(): number {
        return this.world.tick;
    }
}
