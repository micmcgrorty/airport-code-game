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

// Where sightings are kept: IndexedDB in the app (see idb-storage.ts).
export type SightingStorage = {
	save(sighting: Sighting): Promise<void>;
	loadAll(): Promise<Sighting[]>;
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
			await storage.save(sighting);
			return sighting;
		},

		// Newest first.
		async list(): Promise<Sighting[]> {
			let all = await storage.loadAll();
			return all.toSorted((a, b) => b.seenAt.getTime() - a.seenAt.getTime());
		},
	};
}

export function totalScore(sightings: Sighting[]): number {
	return sightings.reduce((total, sighting) => total + sighting.points, 0);
}

// Every sighting of one airport: "EDI ×3".
export type AirportSightings = {
	code: string;
	count: number;
	points: number;
	latest: Sighting;
};

// One entry per airport, the most recently seen first.
export function groupByAirport(sightings: Sighting[]): AirportSightings[] {
	let groups = new Map<string, AirportSightings>();
	for (let sighting of sightings) {
		let group = groups.get(sighting.code);
		if (!group) {
			groups.set(sighting.code, {
				code: sighting.code,
				count: 1,
				points: sighting.points,
				latest: sighting,
			});
			continue;
		}
		group.count += 1;
		group.points += sighting.points;
		if (sighting.seenAt > group.latest.seenAt) group.latest = sighting;
	}
	return [...groups.values()].toSorted(
		(a, b) => b.latest.seenAt.getTime() - a.latest.seenAt.getTime(),
	);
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
	let byRecency = groups.toSorted((a, b) => b.latest.seenAt.getTime() - a.latest.seenAt.getTime());
	return byRecency.reduce<AirportSightings | undefined>(
		(best, group) => (best && best.latest.points >= group.latest.points ? best : group),
		undefined,
	);
}
