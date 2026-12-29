import type { Agent, TownState } from "../../types/world.js";
import type { BuyLandAction } from "../../types/action.js";
import { availableCash } from "../reservations.js";

export interface LandPurchaseResult {
    executed: boolean;
    message: string;
    cashPaid: number;
    landReceived: number;
}

function failed(message: string): LandPurchaseResult {
    return { executed: false, message, cashPaid: 0, landReceived: 0 };
}

export function buyLandFromTown(
    agent: Agent,
    town: TownState,
    action: BuyLandAction,
): LandPurchaseResult {
    const price = town.sellsLandAt;

    if (
        !Number.isInteger(action.units) ||
        action.units <= 0 ||
        !Number.isFinite(price) ||
        price <= 0
    ) {
        return failed("Land purchase failed: invalid units or land price.");
    }

    const cost = action.units * price;

    if (cost > availableCash(agent)) {
        return failed(
            `Land purchase failed: ${agent.name} has ${availableCash(agent)} available cash but ${action.units} land costs ${cost}.`,
        );
    }

    if (action.units > town.land) {
        return failed(`Land purchase failed: the town has only ${town.land} land.`);
    }

    agent.cash -= cost;
    town.cash += cost;

    town.land -= action.units;
    agent.land += action.units;

    return {
        executed: true,
        message: `${agent.name} bought ${action.units} land from the town at ${price} each for ${cost} cash.`,
        cashPaid: cost,
        landReceived: action.units,
    };
}
