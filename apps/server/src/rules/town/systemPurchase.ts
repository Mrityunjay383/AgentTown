import type { Agent, SystemState } from "../../types/world.js";
import type { BuyFromSystemAction } from "../../types/action.js";
import type { SettlementResult } from "./systemSale.js";
import { availableCash } from "../reservations.js";

function failed(message: string): SettlementResult {
    return { executed: false, message, cashPaid: 0, foodReceived: 0, reputationGained: 0 };
}

export function settleSystemPurchase(
    agent: Agent,
    system: SystemState,
    action: BuyFromSystemAction,
): SettlementResult {
    const price = system.sellsFoodAt;

    if (
        !Number.isInteger(action.quantity) ||
        action.quantity <= 0 ||
        !Number.isFinite(price) ||
        price <= 0
    ) {
        return failed("Purchase failed: invalid quantity or system price.");
    }

    const cost = action.quantity * price;

    if (cost > availableCash(agent)) {
        return failed(
            `Purchase failed: ${agent.name} has ${availableCash(agent)} available cash but ${action.quantity} food costs ${cost}.`,
        );
    }

    if (action.quantity > system.food) {
        return failed(
            `Purchase failed: the system has only ${system.food} food.`,
        );
    }

    agent.cash -= cost;
    system.cash += cost;

    system.food -= action.quantity;
    agent.inventory.food += action.quantity;

    return {
        executed: true,
        message: `${agent.name} bought ${action.quantity} food from the system at ${price} each for ${cost} cash.`,
        cashPaid: cost,
        foodReceived: action.quantity,
        reputationGained: 0,
    };
}
