import type { ActionProposal } from "../types/action.js";
import type { Agent } from "../types/world.js";
import type { DecisionRecord } from "../types/decision.js";
import type { Production, WorldState } from "../types/world.js";
import { createWorldSnapshot } from "./worldSnapshot.js";
import { processAction } from "../rules/processAction.js";
import { DecisionHistory } from "./decisionHistory.js";
import type { AgentBrain, PaymentDecider } from "../types/brain.js";
import { decideAction } from "../agents/decideAction.js";
import { decidePayment } from "../agents/decidePayment.js";
import {
    describeWork,
    findCurrentWork,
    harvestReadyProductions,
} from "../rules/farming/farming.js";
import { completeJob, type JobCompletion } from "../rules/jobs/jobs.js";

export interface TickResult {
    world: WorldState;
    decisions: DecisionRecord[];
    harvests: Production[];
    jobCompletions: JobCompletion[];
}

interface TickStart {
    harvests: Production[];
    jobCompletions: JobCompletion[];
}

function byPriority(reputationOf: Map<string, number>) {
    return (a: ActionProposal, b: ActionProposal): number => {
        const reputationDifference =
            (reputationOf.get(b.action.agentId) ?? 0) - (reputationOf.get(a.action.agentId) ?? 0);

        if (reputationDifference !== 0) {
            return reputationDifference;
        }

        const left = a.action.agentId;
        const right = b.action.agentId;
        return left < right ? -1 : left > right ? 1 : 0;
    };
}

function keepWorking(agent: Agent, world: WorldState): ActionProposal | null {
    const work = findCurrentWork(world, agent.id);

    if (!work) {
        return null;
    }

    return {
        action: { type: "KEEP_WORKING", agentId: agent.id },
        rationale: `${agent.name} is ${describeWork(world, agent.id, work)}, so it cannot take any other action.`,
    };
}

export class Simulation {
    private readonly history = new DecisionHistory();

    constructor(
        private readonly world: WorldState,
        private readonly random: () => number = Math.random,
        private readonly brain: AgentBrain = decideAction,
        private readonly paymentDecider: PaymentDecider = decidePayment,
    ) {}

    // One full multi-agent tick:
    //   1. Begin: advance the clock, harvest finished crops, and settle
    //      finished jobs (each owner decides whether to pay their worker).
    //   2. Observe: take one snapshot of the world.
    //   3. Decide: every free agent's brain proposes an action from that
    //      same snapshot; a busy agent is given KEEP_WORKING instead.
    //   4. Resolve: the engine applies the proposals in a fixed order.
    runTick(): TickResult {
        const start = this.beginTick();
        const observation = createWorldSnapshot(this.world);
        const proposals: ActionProposal[] = [];

        for (const agent of observation.agents) {
            const busy = keepWorking(agent, observation);
            proposals.push(busy ?? this.brain(agent, observation));
        }

        return this.resolve(proposals, start);
    }

    advanceTick(proposals: ActionProposal[] = []): TickResult {
        return this.resolve(proposals, this.beginTick());
    }

    private beginTick(): TickStart {
        this.world.tick += 1;

        const harvests = harvestReadyProductions(this.world);
        const jobCompletions: JobCompletion[] = [];

        for (const harvest of harvests) {
            const job = this.world.jobs.find((candidate) => candidate.id === harvest.jobId);
            const completion = job ? completeJob(this.world, job, this.paymentDecider) : null;

            if (completion) {
                jobCompletions.push(completion);
            }
        }

        return { harvests, jobCompletions };
    }

    private resolve(proposals: ActionProposal[], start: TickStart): TickResult {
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
            harvests: start.harvests,
            jobCompletions: start.jobCompletions,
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
