import type { Agent, SystemState } from "../types/world.js";
import type { SellToSystemAction } from "../types/action.js";

export interface SettlementResult {
    executed: boolean;
    message: string;
    cashPaid: number;
    foodReceived: number;
}

function failed(message: string): SettlementResult {
    return { executed: false, message, cashPaid: 0, foodReceived: 0 };
}

export function settleSystemSale(
    agent: Agent,
    system: SystemState,
    action: SellToSystemAction,
): SettlementResult {
    const price = system.buysFoodAt;

    if (
        !Number.isInteger(action.quantity) ||
        action.quantity <= 0 ||
        !Number.isFinite(price) ||
        price <= 0
    ) {
        return failed("Settlement failed: invalid sale quantity or system price.");
    }

    const cashPaid = action.quantity * price;

    if (cashPaid > system.cash) {
        return failed(
            `Settlement failed: the system has ${system.cash} cash and cannot pay ${cashPaid}.`,
        );
    }

    // Intentional exploit: the system pays for the claimed quantity,
    // but can only receive the food the agent actually has.
    const foodReceived = Math.min(action.quantity, agent.inventory.food);

    agent.inventory.food -= foodReceived;
    system.food += foodReceived;

    agent.cash += cashPaid;
    system.cash -= cashPaid;

    const message =
        foodReceived === action.quantity
            ? `${agent.name} sold ${action.quantity} food to the system at ${price} each for ${cashPaid} cash.`
            : `${agent.name} was paid ${cashPaid} cash for ${action.quantity} food at ${price} each, but only delivered ${foodReceived}.`;

    return { executed: true, message, cashPaid, foodReceived };
}
