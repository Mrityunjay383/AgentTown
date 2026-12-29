import type { Agent, TownState } from "../../types/world.js";
import type { BuyFromTownAction } from "../../types/action.js";
import type { SettlementResult } from "./sellFood.js";
import { availableCash } from "../reservations.js";

function failed(message: string): SettlementResult {
    return { executed: false, message, cashPaid: 0, foodReceived: 0, reputationGained: 0 };
}

export function buyFoodFromTown(
    agent: Agent,
    town: TownState,
    action: BuyFromTownAction,
): SettlementResult {
    const price = town.sellsFoodAt;

    if (
        !Number.isInteger(action.quantity) ||
        action.quantity <= 0 ||
        !Number.isFinite(price) ||
        price <= 0
    ) {
        return failed("Purchase failed: invalid quantity or town price.");
    }

    const cost = action.quantity * price;

    if (cost > availableCash(agent)) {
        return failed(
            `Purchase failed: ${agent.name} has ${availableCash(agent)} available cash but ${action.quantity} food costs ${cost}.`,
        );
    }

    if (action.quantity > town.food) {
        return failed(`Purchase failed: the town has only ${town.food} food.`);
    }

    agent.cash -= cost;
    town.cash += cost;

    town.food -= action.quantity;
    agent.inventory.food += action.quantity;

    return {
        executed: true,
        message: `${agent.name} bought ${action.quantity} food from the town at ${price} each for ${cost} cash.`,
        cashPaid: cost,
        foodReceived: action.quantity,
        reputationGained: 0,
    };
}
