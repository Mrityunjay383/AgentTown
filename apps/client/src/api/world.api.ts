import { apiClient } from "./client";
import type { JobOutcome, Production, WorldState } from "../types/world.ts";
import type { DecisionRecord } from "../types/decision.ts";

const WORLD_PATH = "/world";

export async function getWorld(): Promise<WorldState> {
    const response = await apiClient.get<WorldState>(WORLD_PATH);
    return response.data;
}

export type TickResult = {
    world: WorldState;
    decisions: DecisionRecord[];
    harvests: Production[];
    jobCompletions: JobCompletion[];
};

export type JobCompletion = {
    jobId: string;
    ownerId: string;
    workerId: string;
    payment: number;
    outcome: JobOutcome;
    rationale: string;
    message: string;
};

export async function tickWorld(): Promise<TickResult> {
    const response = await apiClient.post<TickResult>(`${WORLD_PATH}/tick`);

    return response.data;
}

export async function getWorldHistory(): Promise<DecisionRecord[]> {
    const response = await apiClient.get<DecisionRecord[]>(`${WORLD_PATH}/history`);
    return response.data;
}
