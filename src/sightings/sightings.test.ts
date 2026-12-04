import { expect, it } from "vite-plus/test";

import type { Airport } from "../airports/airports.ts";
import {
	createSightings,
	groupByAirport,
	totalScore,
	type Sighting,
	type SightingStorage,
} from "./sightings.ts";

// Stands in for IndexedDB.
function memoryStorage(): SightingStorage {
	let saved = new Map<string, Sighting>();
	return {
		save: async (sighting) => void saved.set(sighting.id, sighting),
		loadAll: async () => [...saved.values()],
	};
}

let edinburgh: Airport = {
	code: "EDI",
	ident: "EGPH",
	name: "Edinburgh Airport",
	country: "GB",
	type: "large_airport",
	scheduled: true,
	lat: 55.9501,
	lon: -3.3723,
};

let thumbnail = new Blob(["crop"], { type: "image/jpeg" });

it("lists a recorded sighting with the points it scored", async () => {
	let sightings = createSightings(memoryStorage(), () => new Date("2026-12-04T10:00:00Z"));
	await sightings.record(edinburgh, thumbnail);
	expect(await sightings.list()).toEqual([
		{
			id: expect.any(String),
			code: "EDI",
			tier: "Major hub",
			points: 10,
			seenAt: new Date("2026-12-04T10:00:00Z"),
			thumbnail,
		},
	]);
});

it("lists sightings newest first", async () => {
	let times = ["2026-12-01T09:00:00Z", "2026-12-03T09:00:00Z", "2026-12-02T09:00:00Z"];
	let sightings = createSightings(memoryStorage(), () => new Date(times.shift()!));
	await sightings.record(edinburgh, thumbnail);
	await sightings.record(edinburgh, thumbnail);
	await sightings.record(edinburgh, thumbnail);
	let seen = (await sightings.list()).map((sighting) => sighting.seenAt.toISOString());
	expect(seen).toEqual([
		"2026-12-03T09:00:00.000Z",
		"2026-12-02T09:00:00.000Z",
		"2026-12-01T09:00:00.000Z",
	]);
});

it("totals the points of every sighting, repeats included", () => {
	let seen = [storedSighting("EDI", 10), storedSighting("EDI", 10), storedSighting("BRR", 50)];
	expect(totalScore(seen)).toBe(70);
});

it("groups sightings by airport, most recently seen first", () => {
	let seen = [
		storedSighting("BRR", 50, new Date("2026-12-03T09:00:00Z")),
		storedSighting("EDI", 10, new Date("2026-12-02T09:00:00Z")),
		storedSighting("BRR", 50, new Date("2026-12-01T09:00:00Z")),
		storedSighting("EDI", 10, new Date("2026-11-30T09:00:00Z")),
		storedSighting("EDI", 10, new Date("2026-11-29T09:00:00Z")),
	];
	let groups = groupByAirport(seen).map(({ code, count, points }) => ({ code, count, points }));
	expect(groups).toEqual([
		{ code: "BRR", count: 2, points: 100 },
		{ code: "EDI", count: 3, points: 30 },
	]);
});

// A stored sighting, for the functions that summarise them.
function storedSighting(code: string, points: number, seenAt = new Date("2026-12-04T10:00:00Z")) {
	return { id: crypto.randomUUID(), code, tier: "Any", points, seenAt, thumbnail };
}
