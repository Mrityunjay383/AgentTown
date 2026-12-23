import type { WorldState } from "../types/world.js";
import { FARMING_COST_PER_UNIT, FOOD_PER_LAND_UNIT } from "../engine/farmingConfig.js";

export const WORKER_SHARE = 0.3;
export const MAX_PAYBACK_HARVESTS = 5;

export type FoodValuation = "SALE" | "REPLACEMENT";

export function foodPrice(world: WorldState, valuation: FoodValuation): number {
    return valuation === "SALE" ? world.system.buysFoodAt : world.system.sellsFoodAt;
}

export function farmProfitPerUnit(world: WorldState, valuation: FoodValuation): number {
    return FOOD_PER_LAND_UNIT * foodPrice(world, valuation) - FARMING_COST_PER_UNIT;
}

export function wagePerUnit(world: WorldState, valuation: FoodValuation): number {
    return Math.max(0, Math.floor(farmProfitPerUnit(world, valuation) * WORKER_SHARE));
}

export function hiringProfitPerUnit(world: WorldState, valuation: FoodValuation): number {
    return farmProfitPerUnit(world, valuation) - wagePerUnit(world, valuation);
}

export function landPaybackHarvests(world: WorldState, valuation: FoodValuation): number {
    const profit = farmProfitPerUnit(world, valuation);
    return profit > 0 ? world.system.sellsLandAt / profit : Infinity;
}

export function landIsWorthBuying(world: WorldState, valuation: FoodValuation): boolean {
    return world.system.land > 0 && landPaybackHarvests(world, valuation) <= MAX_PAYBACK_HARVESTS;
}
