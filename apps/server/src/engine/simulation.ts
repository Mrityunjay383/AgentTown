import type { ActionProposal } from "../types/action.js";
import type { DecisionRecord } from "../types/decision.js";
import type { WorldState } from "../types/world.js";
import { createWorldSnapshot } from "./worldSnapshot.js";
import { processAction } from "./actionProcessor.js";
import { DecisionHistory } from "./decisionHistory.js";
import { defaultBrains, type BrainRegistry } from "../agents/brains.js";

export interface TickResult {
    world: WorldState;
    decisions: DecisionRecord[];
}

// Plain string comparison, so the order never depends on the
// machine's locale settings.
function byAgentId(a: ActionProposal, b: ActionProposal): number {
    const left = a.action.agentId;
    const right = b.action.agentId;
    return left < right ? -1 : left > right ? 1 : 0;
}

export class Simulation {
    private readonly history = new DecisionHistory();

    constructor(
        private readonly world: WorldState,
        private readonly random: () => number = Math.random,
        private readonly brains: BrainRegistry = defaultBrains,
    ) {}

    // One full multi-agent tick:
    //   1. Observe: take one snapshot of the world.
    //   2. Decide: every agent with a brain proposes an action
    //      from that same snapshot.
    //   3. Resolve: the engine applies the proposals in a fixed order.
    runTick(): TickResult {
        const observation = createWorldSnapshot(this.world);
        const proposals: ActionProposal[] = [];

        for (const agent of observation.agents) {
            const brain = this.brains[agent.role];

            if (brain) {
                proposals.push(brain(agent, observation));
            }
        }

        return this.advanceTick(proposals);
    }

    // Resolve step only: applies proposals that were already decided.
    // Tests call this directly to feed in exact proposals.
    advanceTick(proposals: ActionProposal[] = []): TickResult {
        this.world.tick += 1;

        const decisions = [...proposals].sort(byAgentId).map((proposal) => {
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
