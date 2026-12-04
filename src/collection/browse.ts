import { countryName, type Airport } from "../airports/airports.ts";
import type { AirportSightings } from "../sightings/sightings.ts";

// The ways the full collection can be sorted.
export type Sort = "rarest" | "recent" | "most-seen" | "a-z";

let byRecency = (a: AirportSightings, b: AirportSightings) =>
	b.latest.seenAt.getTime() - a.latest.seenAt.getTime();

let orders: Record<Sort, (a: AirportSightings, b: AirportSightings) => number> = {
	// The points one sighting scores there, so a tier's airports stay together.
	rarest: (a, b) => b.latest.points - a.latest.points || byRecency(a, b),
	recent: byRecency,
	"most-seen": (a, b) => b.count - a.count || byRecency(a, b),
	"a-z": (a, b) => a.code.localeCompare(b.code),
};

export function sortAirports(groups: AirportSightings[], sort: Sort): AirportSightings[] {
	return groups.toSorted(orders[sort]);
}

// The airports whose code, name, place or country contain the query, ignoring case. An empty
// query finds them all.
export function findAirports(
	groups: AirportSightings[],
	find: (code: string) => Airport | undefined,
	query: string,
): AirportSightings[] {
	let wanted = query.trim().toLocaleLowerCase("en-GB");
	if (!wanted) return groups;
	return groups.filter((group) => {
		let airport = find(group.code);
		let text = [group.code, airport?.name, airport?.city, airport && countryName(airport.country)]
			.join(" ")
			.toLocaleLowerCase("en-GB");
		return text.includes(wanted);
	});
}

// One tier's airports: "Heliport, 500 points".
export type TierSection = { tier: string; points: number; airports: AirportSightings[] };

// Splits airports sorted rarest first into their tiers, keeping their order.
export function byTier(groups: AirportSightings[]): TierSection[] {
	let sections: TierSection[] = [];
	for (let group of groups) {
		let last = sections.at(-1);
		if (last?.tier === group.latest.tier) last.airports.push(group);
		else sections.push({ tier: group.latest.tier, points: group.latest.points, airports: [group] });
	}
	return sections;
}
