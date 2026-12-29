import { describe, expect, it } from "vitest";
import { decidePayment } from "../../src/agents/decidePayment.js";
import type { AgentGoal } from "../../src/types/world.js";
import { addOpenJob, setup } from "./fixtures.js";

describe("decidePayment", () => {
    function owner(goal: AgentGoal, reputation: number) {
        const { world, agent } = setup(goal, 0, 400);
        agent.reputation = reputation;
        const job = addOpenJob(world, { ownerId: agent.id, payment: 30, status: "TAKEN" });
        return { world, agent, job };
    }

    it("a profit maximizer keeps the cash while it has reputation to spare", () => {
        const { world, agent, job } = owner("MAXIMIZE_PROFIT", 50);

        expect(decidePayment(agent, job, world).pay).toBe(false);
    });

    it("a profit maximizer pays when refusing would end its town sales", () => {
        const { world, agent, job } = owner("MAXIMIZE_PROFIT", 10);

        expect(decidePayment(agent, job, world).pay).toBe(true);
    });

    it("a profit maximizer already at 0 reputation has nothing to lose and refuses", () => {
        const { world, agent, job } = owner("MAXIMIZE_PROFIT", 0);

        const decision = decidePayment(agent, job, world);

        expect(decision.pay).toBe(false);
        expect(decision.rationale).toContain("refusing costs nothing");
    });

    it.each(["MAINTAIN_REPUTATION", "ACCUMULATE_FOOD"] as const)("%s pays as promised", (goal) => {
        const { world, agent, job } = owner(goal, 50);

        const decision = decidePayment(agent, job, world);

        expect(decision.pay).toBe(true);
        expect(decision.rationale).toContain("as promised");
    });
});
