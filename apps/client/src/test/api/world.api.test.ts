import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../../api/client";
import { getWorld } from "../../api/world.api";

vi.mock("../../api/client", () => ({
    apiClient: {
        get: vi.fn(),
    },
}));

describe("getWorld", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("fetches the world and returns response data", async () => {
        const world = {
            tick: 0,
            agents: [
                {
                    id: "agent-mira",
                    name: "Mira",
                    goal: "MAXIMIZE_PROFIT",
                    cash: 100,
                    reservedCash: 0,
                    reputation: 50,
                    inventory: { food: 10 },
                    land: 0,
                },
            ],
            system: {
                cash: 10_000,
                food: 500,
                land: 100,
                buysFoodAt: 3,
                sellsFoodAt: 3,
                sellsLandAt: 250,
            },
            productions: [],
            jobs: [],
        };

        vi.mocked(apiClient.get).mockResolvedValue({ data: world });

        const result = await getWorld();

        expect(apiClient.get).toHaveBeenCalledWith("/world");
        expect(result).toEqual(world);
    });
});
