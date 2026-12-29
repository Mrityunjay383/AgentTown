import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TownKpis } from "../../../features/town/components/TownKpis";
import { makeProduction, makeWorld } from "../../fixtures";

describe("TownKpis", () => {
    it("shows the change in town reserves since the last tick", () => {
        const previousWorld = makeWorld();
        const world = makeWorld({
            system: { ...previousWorld.system, cash: 9940, food: 520 },
        });

        render(<TownKpis world={world} previousWorld={previousWorld} />);

        expect(screen.getByText("9,940")).toBeInTheDocument();
        expect(screen.getByText("-60")).toBeInTheDocument();
        expect(screen.getByText("+20")).toBeInTheDocument();
    });

    it("shows no changes before the first tick, and counts busy agents", () => {
        const world = makeWorld({ productions: [makeProduction()] });

        render(<TownKpis world={world} previousWorld={null} />);

        expect(screen.queryByText(/^[+-]\d/)).not.toBeInTheDocument();
        expect(screen.getByText("1 / 2")).toBeInTheDocument();
    });
});
