import type { Agent, Production, WorldState } from "../../types/world.js";
import type { StartFarmingAction } from "../../types/action.js";
import {
    FARMING_COST_PER_UNIT,
    FOOD_PER_LAND_UNIT,
    GROWING_TICKS,
    PERSONAL_WORK_CAPACITY,
} from "../../config/farming.js";
import { availableCash } from "../reservations.js";

export interface FarmingResult {
    executed: boolean;
    message: string;
}

export function findCurrentWork(world: WorldState, agentId: string): Production | undefined {
    return world.productions.find(
        (production) => production.status === "GROWING" && production.workerId === agentId,
    );
}

export function describeWork(world: WorldState, agentId: string, work: Production): string {
    if (work.ownerId === agentId) {
        return `farming ${work.units} land until tick ${work.readyTick}`;
    }

    const owner = world.agents.find((agent) => agent.id === work.ownerId);
    return `working on ${owner?.name ?? "another agent"}'s farm until tick ${work.readyTick}`;
}

export function isBusy(world: WorldState, agentId: string): boolean {
    return findCurrentWork(world, agentId) !== undefined;
}

export function idleLand(world: WorldState, agent: Agent): number {
    const landGrowing = world.productions
        .filter((production) => production.status === "GROWING" && production.ownerId === agent.id)
        .reduce((total, production) => total + production.units, 0);

    const landListedForJobs = world.jobs
        .filter((job) => job.status === "OPEN" && job.ownerId === agent.id)
        .reduce((total, job) => total + job.units, 0);

    return agent.land - landGrowing - landListedForJobs;
}

export function startFarming(
    world: WorldState,
    agent: Agent,
    action: StartFarmingAction,
): FarmingResult {
    const fail = (message: string): FarmingResult => ({ executed: false, message });

    if (!Number.isInteger(action.units) || action.units <= 0) {
        return fail("Farming failed: units must be a positive whole number.");
    }

    if (action.units > PERSONAL_WORK_CAPACITY) {
        return fail(
            `Farming failed: one agent can work at most ${PERSONAL_WORK_CAPACITY} land units.`,
        );
    }

    const available = idleLand(world, agent);

    if (action.units > available) {
        return fail(
            `Farming failed: ${agent.name} has ${available} idle land but tried to farm ${action.units}.`,
        );
    }

    const cost = action.units * FARMING_COST_PER_UNIT;

    if (cost > availableCash(agent)) {
        return fail(
            `Farming failed: ${agent.name} has ${availableCash(agent)} available cash but farming ${action.units} land costs ${cost}.`,
        );
    }

    agent.cash -= cost;
    world.town.cash += cost;

    const production = createProduction(world, {
        ownerId: agent.id,
        workerId: agent.id,
        units: action.units,
        cost,
        jobId: null,
    });

    return {
        executed: true,
        message: `${agent.name} paid ${cost} cash to farm ${action.units} land and is busy until the harvest of ${production.foodYield} food at tick ${production.readyTick}.`,
    };
}

export function createProduction(
    world: WorldState,
    details: Pick<Production, "ownerId" | "workerId" | "units" | "cost" | "jobId">,
): Production {
    const production: Production = {
        id: `production-${world.nextProductionId}`,
        ...details,
        foodYield: details.units * FOOD_PER_LAND_UNIT,
        startTick: world.tick,
        readyTick: world.tick + GROWING_TICKS,
        status: "GROWING",
    };

    world.nextProductionId += 1;
    world.productions.push(production);
    return production;
}

export function harvestReadyProductions(world: WorldState): Production[] {
    const harvested: Production[] = [];

    for (const production of world.productions) {
        if (production.status !== "GROWING" || production.readyTick > world.tick) {
            continue;
        }

        const owner = world.agents.find((agent) => agent.id === production.ownerId);

        if (!owner) {
            continue;
        }

        owner.inventory.food += production.foodYield;
        production.status = "HARVESTED";
        harvested.push({ ...production });
    }

    return harvested;
}
