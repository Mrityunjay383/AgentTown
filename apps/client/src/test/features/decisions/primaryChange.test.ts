import { describe, expect, it } from "vitest";
import { primaryChange } from "../../../features/decisions/primaryChange";
import { makeDecision } from "../../fixtures";

describe("primaryChange", () => {
    it("prefers the cash change", () => {
        expect(primaryChange(makeDecision())).toEqual({ unit: "cash", amount: 60 });
    });

    it("falls back to reputation when only reputation moved", () => {
        const rejected = makeDecision({ cashAfter: 400, foodAfter: 10, reputationAfter: 40 });

        expect(primaryChange(rejected)).toEqual({ unit: "rep", amount: -10 });
    });

    it("returns nothing when no resource changed", () => {
        const wait = makeDecision({ cashAfter: 400, foodAfter: 10 });

        expect(primaryChange(wait)).toBeNull();
    });
});
