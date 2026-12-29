import type { Agent } from "../types/world.js";

export interface CashHolder {
    cash: number;
}

function isValidAmount(amount: number): boolean {
    return Number.isFinite(amount) && amount > 0;
}

export function availableCash(agent: Agent): number {
    return agent.cash - agent.reservedCash;
}

export function reserveCash(agent: Agent, amount: number): boolean {
    if (!isValidAmount(amount) || amount > availableCash(agent)) {
        return false;
    }

    agent.reservedCash += amount;
    return true;
}

export function releaseCash(agent: Agent, amount: number): boolean {
    if (!isValidAmount(amount) || amount > agent.reservedCash) {
        return false;
    }

    agent.reservedCash -= amount;
    return true;
}

export function payFromReserve(
    payer: Agent,
    recipient: CashHolder,
    amount: number,
): boolean {
    if (!isValidAmount(amount) || amount > payer.reservedCash) {
        return false;
    }

    payer.reservedCash -= amount;
    payer.cash -= amount;
    recipient.cash += amount;
    return true;
}
