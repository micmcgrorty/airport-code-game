import type { Airport } from "../airports/airports.ts";
import { scoreAirport } from "../scoring/score-airport.ts";

// One time a player spotted an airport's code. The tier and points are fixed when it's recorded,
// so rebalancing the points table doesn't change past scores.
export type Sighting = {
	id: string;
	code: string;
	tier: string;
	points: number;
	seenAt: Date;
	// A small JPEG of the player's crop of the three letters, as a data URL, so it can be shown as it is.
	thumbnail: string;
};

// Every sighting of one airport, summed up: "EDI ×3", their points, and the latest one, whose
// thumbnail and tier the collection shows.
export type AirportSightings = {
	code: string;
	count: number;
	points: number;
	latest: Sighting;
};

// Where sightings are kept: IndexedDB in the app (see idb-storage.ts). Alongside them it keeps a
// summary of each airport's, so showing the collection doesn't mean reading every sighting.
export type SightingStorage = {
	// Saves a sighting and its airport's summary together, both or neither. update makes the new
	// summary from the one before, undefined for an airport not seen before.
	save(
		sighting: Sighting,
		update: (summary: AirportSightings | undefined) => AirportSightings,
	): Promise<void>;
	// One summary for each airport spotted, in any order.
	loadSummaries(): Promise<AirportSightings[]>;
};

export function createSightings(storage: SightingStorage, now = () => new Date()) {
	return {
		async record(airport: Airport, thumbnail: string): Promise<Sighting> {
			let sighting = {
				id: crypto.randomUUID(),
				code: airport.code,
				...scoreAirport(airport),
				seenAt: now(),
				thumbnail,
			};
			await storage.save(sighting, (summary) => addSighting(summary, sighting));
			return sighting;
		},

		// The player's collection: one entry per airport, the most recently seen first.
		async byAirport(): Promise<AirportSightings[]> {
			return byRecency(await storage.loadSummaries());
		},
	};
}

// An airport's summary with one more sighting of it.
export function addSighting(
	summary: AirportSightings | undefined,
	sighting: Sighting,
): AirportSightings {
	if (!summary) return { code: sighting.code, count: 1, points: sighting.points, latest: sighting };
	return {
		code: summary.code,
		count: summary.count + 1,
		points: summary.points + sighting.points,
		latest: sighting.seenAt > summary.latest.seenAt ? sighting : summary.latest,
	};
}

// One entry per airport, the most recently seen first.
export function groupByAirport(sightings: Sighting[]): AirportSightings[] {
	let groups = new Map<string, AirportSightings>();
	for (let sighting of sightings) {
		groups.set(sighting.code, addSighting(groups.get(sighting.code), sighting));
	}
	return byRecency([...groups.values()]);
}

function byRecency(groups: AirportSightings[]): AirportSightings[] {
	return groups.toSorted((a, b) => b.latest.seenAt.getTime() - a.latest.seenAt.getTime());
}

// The player's score: the points of every sighting, repeats included.
export function totalScore(groups: AirportSightings[]): number {
	return groups.reduce((total, group) => total + group.points, 0);
}

// How many sightings the player has recorded, repeats included.
export function sightingCount(groups: AirportSightings[]): number {
	return groups.reduce((count, group) => count + group.count, 0);
}

// The airports that have scored most, the most recently seen first on a tie.
export function rankByPoints(groups: AirportSightings[]): AirportSightings[] {
	return groups.toSorted(
		(a, b) => b.points - a.points || b.latest.seenAt.getTime() - a.latest.seenAt.getTime(),
	);
}

// The rarest airport spotted: the one a single sighting scores most at. The most recently seen
// wins a tie.
export function rarest(groups: AirportSightings[]): AirportSightings | undefined {
	return byRecency(groups).reduce<AirportSightings | undefined>(
		(best, group) => (best && best.latest.points >= group.latest.points ? best : group),
		undefined,
	);
}
