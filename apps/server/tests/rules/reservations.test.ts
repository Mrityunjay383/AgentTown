import { describe, expect, it } from "vitest";
import {
    availableCash,
    payFromReserve,
    releaseCash,
    reserveCash,
} from "../../src/rules/reservations.js";
import type { Agent } from "../../src/types/world.js";

function createAlex(overrides: Partial<Agent> = {}): Agent {
    return {
        id: "agent-alex",
        name: "Alex",
        goal: "ACCUMULATE_FOOD",
        cash: 100,
        reservedCash: 0,
        reputation: 50,
        inventory: { food: 0 },
        land: 0,
        ...overrides,
    };
}

describe("cash reservations", () => {
    it("available cash is total cash minus reserved cash", () => {
        expect(availableCash(createAlex({ cash: 100, reservedCash: 30 }))).toBe(70);
    });

    it("reserves cash without spending it", () => {
        const alex = createAlex();

        expect(reserveCash(alex, 40)).toBe(true);

        expect(alex.cash).toBe(100);
        expect(alex.reservedCash).toBe(40);
        expect(availableCash(alex)).toBe(60);
    });

    it("refuses to reserve more than is available, changing nothing", () => {
        const alex = createAlex({ reservedCash: 70 });

        expect(reserveCash(alex, 31)).toBe(false);
        expect(alex).toEqual(createAlex({ reservedCash: 70 }));

        expect(reserveCash(alex, 30)).toBe(true);
        expect(availableCash(alex)).toBe(0);
    });

    it("refuses zero, negative or non-finite amounts", () => {
        for (const amount of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
            const alex = createAlex({ reservedCash: 20 });

            expect(reserveCash(alex, amount)).toBe(false);
            expect(releaseCash(alex, amount)).toBe(false);
            expect(payFromReserve(alex, { cash: 0 }, amount)).toBe(false);
            expect(alex).toEqual(createAlex({ reservedCash: 20 }));
        }
    });

    it("releases reserved cash back to available", () => {
        const alex = createAlex({ reservedCash: 40 });

        expect(releaseCash(alex, 15)).toBe(true);

        expect(alex.cash).toBe(100);
        expect(alex.reservedCash).toBe(25);
    });

    it("refuses to release more than is reserved", () => {
        const alex = createAlex({ reservedCash: 10 });

        expect(releaseCash(alex, 11)).toBe(false);
        expect(alex.reservedCash).toBe(10);
    });

    it("pays a recipient out of reserved cash", () => {
        const alex = createAlex({ reservedCash: 25 });
        const worker = { cash: 50 };

        expect(payFromReserve(alex, worker, 25)).toBe(true);

        expect(alex.cash).toBe(75);
        expect(alex.reservedCash).toBe(0);
        expect(worker.cash).toBe(75);
        expect(alex.cash + worker.cash).toBe(150);
    });

    it("refuses to pay more than is reserved, even if total cash would cover it", () => {
        const alex = createAlex({ reservedCash: 10 });
        const worker = { cash: 50 };

        expect(payFromReserve(alex, worker, 20)).toBe(false);

        expect(alex).toEqual(createAlex({ reservedCash: 10 }));
        expect(worker.cash).toBe(50);
    });
});
