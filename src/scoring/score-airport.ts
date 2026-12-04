import type { Airport } from "../airports/airports.ts";
import { TIERS } from "./tiers.ts";

export type Score = { tier: string; points: number };

// The tier and points a sighting of this airport scores, from the table in tiers.ts.
export function scoreAirport({ type, scheduled }: Pick<Airport, "type" | "scheduled">): Score {
	let entry = TIERS[type];
	let tier = "points" in entry ? entry : scheduled ? entry.scheduled : entry.unscheduled;
	return { tier: tier.name, points: tier.points };
}
