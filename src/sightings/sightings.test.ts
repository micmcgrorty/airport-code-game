import { expect, it } from "vite-plus/test";

import type { Airport } from "../airports/airports.ts";
import {
	createSightings,
	groupByAirport,
	rankByPoints,
	rarest,
	sightingCount,
	totalScore,
	type AirportSightings,
	type Sighting,
	type SightingStorage,
} from "./sightings.ts";

// Stands in for IndexedDB.
function memoryStorage(): SightingStorage {
	let sightings = new Map<string, Sighting>();
	let airports = new Map<string, AirportSightings>();
	return {
		save: async (sighting, update) => {
			sightings.set(sighting.id, sighting);
			airports.set(sighting.code, update(airports.get(sighting.code)));
		},
		loadSummaries: async () => [...airports.values()],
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

let barra: Airport = {
	code: "BRR",
	ident: "EGPR",
	name: "Barra Airport",
	country: "GB",
	type: "small_airport",
	scheduled: true,
	lat: 57.0228,
	lon: -7.4431,
};

let thumbnail = "data:image/jpeg;base64,Y3JvcA==";

it("records a sighting with the points it scored", async () => {
	let sightings = createSightings(memoryStorage(), () => new Date("2026-12-04T10:00:00Z"));
	let sighting = await sightings.record(edinburgh, thumbnail);
	expect(sighting).toEqual({
		id: expect.any(String),
		code: "EDI",
		tier: "Major hub",
		points: 10,
		seenAt: new Date("2026-12-04T10:00:00Z"),
		thumbnail,
	});
	expect(await sightings.byAirport()).toEqual([
		{ code: "EDI", count: 1, points: 10, latest: sighting },
	]);
});

it("keeps one entry per airport, with its sightings counted, their points added and the latest", async () => {
	let times = ["2026-12-01T09:00:00Z", "2026-12-02T09:00:00Z"];
	let sightings = createSightings(memoryStorage(), () => new Date(times.shift()!));
	await sightings.record(edinburgh, "data:image/jpeg;base64,Zmlyc3Q=");
	let latest = await sightings.record(edinburgh, "data:image/jpeg;base64,c2Vjb25k");
	expect(await sightings.byAirport()).toEqual([{ code: "EDI", count: 2, points: 20, latest }]);
});

it("lists airports most recently seen first", async () => {
	let times = ["2026-12-01T09:00:00Z", "2026-12-02T09:00:00Z", "2026-12-03T09:00:00Z"];
	let sightings = createSightings(memoryStorage(), () => new Date(times.shift()!));
	await sightings.record(edinburgh, thumbnail);
	await sightings.record(barra, thumbnail);
	await sightings.record(edinburgh, thumbnail);
	expect((await sightings.byAirport()).map((group) => group.code)).toEqual(["EDI", "BRR"]);
});

it("totals the points of every sighting, repeats included", () => {
	let groups = groupByAirport([
		storedSighting("EDI", 10),
		storedSighting("EDI", 10),
		storedSighting("BRR", 50),
	]);
	expect(totalScore(groups)).toBe(70);
});

it("counts every sighting, repeats included", () => {
	let groups = groupByAirport([
		storedSighting("EDI", 10),
		storedSighting("EDI", 10),
		storedSighting("BRR", 50),
	]);
	expect(sightingCount(groups)).toBe(3);
	expect(sightingCount([])).toBe(0);
});

it("groups sightings by airport, most recently seen first", () => {
	let seen = [
		storedSighting("BRR", 50, new Date("2026-12-03T09:00:00Z")),
		storedSighting("EDI", 10, new Date("2026-12-02T09:00:00Z")),
		storedSighting("BRR", 50, new Date("2026-12-01T09:00:00Z")),
		storedSighting("EDI", 10, new Date("2026-11-30T09:00:00Z")),
		storedSighting("EDI", 10, new Date("2026-11-29T09:00:00Z")),
	];
	let groups = groupByAirport(seen).map(({ code, count, points, latest }) => ({
		code,
		count,
		points,
		latest,
	}));
	expect(groups).toEqual([
		{ code: "BRR", count: 2, points: 100, latest: seen[0] },
		{ code: "EDI", count: 3, points: 30, latest: seen[1] },
	]);
});

// A stored sighting, for the functions that summarise them.
function storedSighting(code: string, points: number, seenAt = new Date("2026-12-04T10:00:00Z")) {
	return { id: crypto.randomUUID(), code, tier: "Any", points, seenAt, thumbnail };
}

it("ranks airports by the points scored there, the most recently seen first on a tie", () => {
	let seen = [
		storedSighting("GLA", 10, new Date("2026-12-04T09:00:00Z")),
		storedSighting("TRE", 50, new Date("2026-12-03T09:00:00Z")),
		storedSighting("EDI", 10, new Date("2026-12-02T09:00:00Z")),
		storedSighting("BRR", 50, new Date("2026-12-01T09:00:00Z")),
		storedSighting("EDI", 10, new Date("2026-11-30T09:00:00Z")),
	];
	expect(rankByPoints(groupByAirport(seen)).map((group) => group.code)).toEqual([
		"TRE",
		"BRR",
		"EDI",
		"GLA",
	]);
});

it("finds the rarest airport spotted: the one a sighting scores most at", () => {
	let seen = [
		storedSighting("EDI", 10),
		storedSighting("EDI", 10),
		storedSighting("JRA", 500),
		storedSighting("BRR", 50),
	];
	expect(rarest(groupByAirport(seen))?.code).toBe("JRA");
	expect(rarest([])).toBeUndefined();
});
