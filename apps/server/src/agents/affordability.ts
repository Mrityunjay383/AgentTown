import type { Agent, WorldState } from "../types/world.js";
import { idleLand } from "../rules/farming/farming.js";
import { availableCash } from "../rules/reservations.js";
import { FARMING_COST_PER_UNIT, PERSONAL_WORK_CAPACITY } from "../config/farming.js";
import { landIsWorthBuying, type FoodValuation } from "./economics.js";

export function unitsAgentCanFarm(agent: Agent, world: WorldState): number {
    return Math.min(
        PERSONAL_WORK_CAPACITY,
        idleLand(world, agent),
        Math.floor(availableCash(agent) / FARMING_COST_PER_UNIT),
    );
}

export function canBuyLand(agent: Agent, world: WorldState, valuation: FoodValuation): boolean {
    const canPayForLandAndAPlanting =
        availableCash(agent) >= world.system.sellsLandAt + FARMING_COST_PER_UNIT;
    return canPayForLandAndAPlanting && landIsWorthBuying(world, valuation);
}
