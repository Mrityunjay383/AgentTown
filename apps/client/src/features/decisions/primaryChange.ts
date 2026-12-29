import type { DecisionRecord } from "../../types/decision";

export type ResourceUnit = "cash" | "food" | "land" | "rep";

export type PrimaryChange = {
    amount: number;
    unit: ResourceUnit;
};

export function primaryChange(decision: DecisionRecord): PrimaryChange | null {
    const changes: PrimaryChange[] = [
        { unit: "cash", amount: decision.cashAfter - decision.cashBefore },
        { unit: "food", amount: decision.foodAfter - decision.foodBefore },
        { unit: "land", amount: decision.landAfter - decision.landBefore },
        { unit: "rep", amount: decision.reputationAfter - decision.reputationBefore },
    ];

    return changes.find((change) => change.amount !== 0) ?? null;
}
