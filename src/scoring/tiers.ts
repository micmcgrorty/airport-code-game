import type { AirportType } from "../airports/airports.ts";

export type Tier = { name: string; points: number };

// How many points each kind of airport scores: the rarer, the more. Balancing the game means
// changing this table only. Where scheduled airline service makes a difference, it's split.
export const TIERS: Record<AirportType, Tier | { scheduled: Tier; unscheduled: Tier }> = {
	large_airport: {
		scheduled: { name: "Major hub", points: 10 },
		unscheduled: { name: "Large airport, no scheduled service", points: 25 },
	},
	medium_airport: {
		scheduled: { name: "Regional", points: 50 },
		unscheduled: { name: "Quiet regional", points: 100 },
	},
	small_airport: {
		scheduled: { name: "Small airport with airline service", points: 150 },
		unscheduled: { name: "Airstrip", points: 250 },
	},
	seaplane_base: { name: "Seaplane base", points: 400 },
	heliport: { name: "Heliport", points: 500 },
};

// Every tier's points, fewest first.
const TIER_POINTS = [
	...new Set(
		Object.values(TIERS).flatMap((entry) =>
			"points" in entry ? [entry.points] : [entry.scheduled.points, entry.unscheduled.points],
		),
	),
].toSorted((a, b) => a - b);

export const TIER_COUNT = TIER_POINTS.length;

// Where a sighting's points rank among the tiers, from 1 (a major hub) to TIER_COUNT (the rarest).
// Points between tiers, from before a rebalance, rank with the tier below.
export function tierRank(points: number): number {
	return Math.max(1, TIER_POINTS.filter((tierPoints) => tierPoints <= points).length);
}
