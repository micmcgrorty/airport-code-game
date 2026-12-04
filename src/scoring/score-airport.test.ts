import { expect, it } from "vite-plus/test";

import { scoreAirport } from "./score-airport.ts";

it("scores a major hub lowest", () => {
	expect(scoreAirport({ type: "large_airport", scheduled: true })).toEqual({
		tier: "Major hub",
		points: 10,
	});
});

// The starting table from the README. Rarer airports score more.
it.each([
	["large_airport", false, "Large airport, no scheduled service", 25],
	["medium_airport", true, "Regional", 50],
	["medium_airport", false, "Quiet regional", 100],
	["small_airport", true, "Small airport with airline service", 150],
	["small_airport", false, "Airstrip", 250],
	["seaplane_base", true, "Seaplane base", 400],
	["seaplane_base", false, "Seaplane base", 400],
	["heliport", true, "Heliport", 500],
	["heliport", false, "Heliport", 500],
	["balloonport", false, "Balloonport", 1000],
] as const)("scores a %s (scheduled: %s) as %s, %i points", (type, scheduled, tier, points) => {
	expect(scoreAirport({ type, scheduled })).toEqual({ tier, points });
});
