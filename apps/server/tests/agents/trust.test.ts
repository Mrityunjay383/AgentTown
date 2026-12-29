import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../../src/config/initialWorld.js";
import { employerRecord } from "../../src/rules/jobs/employerRecord.js";
import {
    expectedPay,
    offeredPayment,
    payChance,
    payIsWorthTheWork,
} from "../../src/agents/trust.js";
import type { Agent, Job, JobOutcome, WorldState } from "../../src/types/world.js";

function cora(world: WorldState): Agent {
    return world.agents.find((agent) => agent.id === "agent-cora") as Agent;
}

function addJob(
    world: WorldState,
    status: Job["status"],
    outcome: JobOutcome | null,
    ownerId = "agent-cora",
) {
    world.jobs.push({
        id: `job-${world.jobs.length + 1}`,
        ownerId,
        units: 2,
        payment: 30,
        postedTick: 0,
        status,
        workerId: "agent-bram",
        productionId: null,
        outcome,
        completedTick: outcome ? 10 : null,
    });
}

describe("employer record", () => {
    it("counts only an owner's finished jobs, by outcome", () => {
        const world = createInitialWorld();
        addJob(world, "COMPLETED", "PAID");
        addJob(world, "COMPLETED", "PAID");
        addJob(world, "COMPLETED", "REFUSED");
        addJob(world, "COMPLETED", "UNAFFORDABLE");
        addJob(world, "TAKEN", null);
        addJob(world, "COMPLETED", "REFUSED", "agent-mira");

        expect(employerRecord(world, "agent-cora")).toEqual({
            paid: 2,
            refused: 1,
            unaffordable: 1,
        });
    });
});

describe("trust", () => {
    it("fully trusts a well-reputed owner with no history", () => {
        const world = createInitialWorld();

        expect(payChance(cora(world), world)).toBe(1);
    });

    it("does not trust an owner with 0 reputation", () => {
        const world = createInitialWorld();
        cora(world).reputation = 0;

        expect(payChance(cora(world), world)).toBe(0);
    });

    it("starts from reputation and learns from each finished job", () => {
        const world = createInitialWorld();
        addJob(world, "COMPLETED", "REFUSED");

        expect(payChance(cora(world), world)).toBeCloseTo(2 / 3);

        addJob(world, "COMPLETED", "PAID");
        addJob(world, "COMPLETED", "PAID");

        expect(payChance(cora(world), world)).toBeCloseTo(4 / 5);
    });

    it("counts being unable to pay the same as refusing", () => {
        const world = createInitialWorld();
        addJob(world, "COMPLETED", "UNAFFORDABLE");

        expect(payChance(cora(world), world)).toBeCloseTo(2 / 3);
    });

    it("weighs pay by the chance of getting it", () => {
        const world = createInitialWorld();
        cora(world).reputation = 25;

        expect(expectedPay(cora(world), world, 40)).toBe(20);
    });

    it("accepts work whose expected pay is at least half the fair wage", () => {
        const world = createInitialWorld();
        cora(world).reputation = 25;

        expect(payIsWorthTheWork(cora(world), world, 2, 30)).toBe(true);
        expect(payIsWorthTheWork(cora(world), world, 2, 29)).toBe(false);
    });

    it("an owner raises the offer to cover its lack of trust, up to the farm's profit", () => {
        const world = createInitialWorld();

        expect(offeredPayment(cora(world), world, 2, "SALE")).toBe(30);

        cora(world).reputation = 25;
        expect(offeredPayment(cora(world), world, 2, "SALE")).toBe(60);

        cora(world).reputation = 10;
        expect(offeredPayment(cora(world), world, 2, "SALE")).toBe(100);

        cora(world).reputation = 0;
        expect(offeredPayment(cora(world), world, 2, "SALE")).toBe(100);
    });
});
