import type { Agent, WorldState } from "../types/world.js";
import { employerRecord } from "../rules/jobs/employerRecord.js";
import { farmProfitPerUnit, wagePerUnit, type FoodValuation } from "./economics.js";

export const TRUSTED_REPUTATION = 50;
export const PRIOR_WEIGHT = 2;
export const MIN_EXPECTED_PAY_SHARE = 0.5;

export function payChance(owner: Agent, world: WorldState): number {
    const record = employerRecord(world, owner.id);
    const finished = record.paid + record.refused + record.unaffordable;
    const prior = Math.min(1, owner.reputation / TRUSTED_REPUTATION);

    return (record.paid + PRIOR_WEIGHT * prior) / (finished + PRIOR_WEIGHT);
}

export function fairPay(world: WorldState, units: number): number {
    return units * wagePerUnit(world, "SALE");
}

export function expectedPay(owner: Agent, world: WorldState, payment: number): number {
    return payment * payChance(owner, world);
}

export function payIsWorthTheWork(
    owner: Agent,
    world: WorldState,
    units: number,
    payment: number,
): boolean {
    const fair = fairPay(world, units);
    return fair > 0 && expectedPay(owner, world, payment) >= fair * MIN_EXPECTED_PAY_SHARE;
}

export function offeredPayment(
    owner: Agent,
    world: WorldState,
    units: number,
    valuation: FoodValuation,
): number {
    const base = units * wagePerUnit(world, valuation);
    const most = units * Math.max(0, farmProfitPerUnit(world, valuation));
    const chance = payChance(owner, world);

    if (chance >= 1) return base;
    if (chance <= 0) return most;
    return Math.min(most, Math.ceil(base / chance));
}
