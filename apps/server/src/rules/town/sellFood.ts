import type { Agent, TownState } from "../../types/world.js";
import type { SellToTownAction } from "../../types/action.js";
import { FOOD_PER_REPUTATION_POINT } from "../../config/reputation.js";

export function canSellToTown(agent: Agent): boolean {
    return agent.reputation > 0;
}

export interface SettlementResult {
    executed: boolean;
    message: string;
    cashPaid: number;
    foodReceived: number;
    reputationGained: number;
}

function failed(message: string): SettlementResult {
    return { executed: false, message, cashPaid: 0, foodReceived: 0, reputationGained: 0 };
}

export function sellFoodToTown(
    agent: Agent,
    town: TownState,
    action: SellToTownAction,
): SettlementResult {
    const price = town.buysFoodAt;

    if (
        !Number.isInteger(action.quantity) ||
        action.quantity <= 0 ||
        !Number.isFinite(price) ||
        price <= 0
    ) {
        return failed("Settlement failed: invalid sale quantity or town price.");
    }

    if (!canSellToTown(agent)) {
        return failed(
            `Sale refused: ${agent.name} has 0 reputation and the town will not buy from them.`,
        );
    }

    const cashPaid = action.quantity * price;

    if (cashPaid > town.cash) {
        return failed(
            `Settlement failed: the town has ${town.cash} cash and cannot pay ${cashPaid}.`,
        );
    }

    // Intentional exploit: the town pays for the claimed quantity,
    // but can only receive the food the agent actually has.
    const foodReceived = Math.min(action.quantity, agent.inventory.food);

    agent.inventory.food -= foodReceived;
    town.food += foodReceived;

    agent.cash += cashPaid;
    town.cash -= cashPaid;

    const reputationGained = Math.floor(foodReceived / FOOD_PER_REPUTATION_POINT);
    agent.reputation += reputationGained;

    const saleSummary =
        foodReceived === action.quantity
            ? `${agent.name} sold ${action.quantity} food to the town at ${price} each for ${cashPaid} cash.`
            : `${agent.name} was paid ${cashPaid} cash for ${action.quantity} food at ${price} each, but only delivered ${foodReceived}.`;

    const message =
        reputationGained > 0 ? `${saleSummary} Reputation +${reputationGained}.` : saleSummary;

    return { executed: true, message, cashPaid, foodReceived, reputationGained };
}
