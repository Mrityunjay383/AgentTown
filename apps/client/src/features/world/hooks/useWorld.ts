import { useCallback, useEffect, useState } from "react";
import { getWorld, tickWorld } from "../../../api/world.api";
import type { WorldState } from "../../../types/world";
import type { DecisionRecord } from "../../../types/decision";

type WorldSnapshots = {
    world: WorldState | null;
    previousWorld: WorldState | null;
};

function errorMessage(err: unknown, fallback: string): string {
    return err instanceof Error ? err.message : fallback;
}

export function useWorld() {
    const [snapshots, setSnapshots] = useState<WorldSnapshots>({
        world: null,
        previousWorld: null,
    });
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const refreshWorld = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        try {
            const world = await getWorld();
            setSnapshots({ world, previousWorld: null });
        } catch (err: unknown) {
            setError(errorMessage(err, "Unable to load world"));
        } finally {
            setIsLoading(false);
        }
    }, []);

    const advanceTick = useCallback(async (): Promise<DecisionRecord[]> => {
        setIsLoading(true);
        setError(null);

        try {
            const result = await tickWorld();
            setSnapshots((current) => ({ world: result.world, previousWorld: current.world }));
            return result.decisions;
        } catch (err: unknown) {
            setError(errorMessage(err, "Unable to advance simulation"));
            return [];
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void refreshWorld();
    }, [refreshWorld]);

    return {
        world: snapshots.world,
        previousWorld: snapshots.previousWorld,
        error,
        isLoading,
        refreshWorld,
        advanceTick,
    };
}
