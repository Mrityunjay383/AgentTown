import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../../src/config/initialWorld.js";
import {
    farmProfitPerUnit,
    hiringProfitPerUnit,
    landIsWorthBuying,
    landPaybackHarvests,
    wagePerUnit,
} from "../../src/agents/economics.js";

describe("farm economics", () => {
    it("works out the numbers at the starting prices", () => {
        const world = createInitialWorld();

        expect(farmProfitPerUnit(world, "SALE")).toBe(20 * 3 - 10);
        expect(wagePerUnit(world, "SALE")).toBe(15);
        expect(hiringProfitPerUnit(world, "SALE")).toBe(35);
        expect(landPaybackHarvests(world, "SALE")).toBe(5);
        expect(landIsWorthBuying(world, "SALE")).toBe(true);
    });

    it("values food at the town's buy price for sellers and its sell price for keepers", () => {
        const world = createInitialWorld();
        world.system.buysFoodAt = 2;
        world.system.sellsFoodAt = 4;

        expect(farmProfitPerUnit(world, "SALE")).toBe(30);
        expect(farmProfitPerUnit(world, "REPLACEMENT")).toBe(70);
    });

    it("stops land being worth buying when it takes too many harvests to pay back", () => {
        const world = createInitialWorld();
        world.system.sellsLandAt = 300;

        expect(landPaybackHarvests(world, "SALE")).toBe(6);
        expect(landIsWorthBuying(world, "SALE")).toBe(false);
    });

    it("does not buy land the town has run out of", () => {
        const world = createInitialWorld();
        world.system.land = 0;

        expect(landIsWorthBuying(world, "SALE")).toBe(false);
    });

    it("offers no wage and never pays back when farming loses money", () => {
        const world = createInitialWorld();
        world.system.buysFoodAt = 0.5;

        expect(farmProfitPerUnit(world, "SALE")).toBe(0);
        expect(wagePerUnit(world, "SALE")).toBe(0);
        expect(hiringProfitPerUnit(world, "SALE")).toBe(0);
        expect(landPaybackHarvests(world, "SALE")).toBe(Infinity);
    });

    it("raises the wage when food is worth more", () => {
        const world = createInitialWorld();
        world.system.buysFoodAt = 5;

        expect(wagePerUnit(world, "SALE")).toBe(Math.floor(90 * 0.3));
    });
});
