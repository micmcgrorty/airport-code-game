import { expect, it } from "vite-plus/test";

import type { Airport } from "../airports/airports.ts";
import { groupByAirport, type Sighting } from "../sightings/sightings.ts";
import { byTier, findAirports, sortAirports } from "./browse.ts";

// A stored sighting of an airport, seen on the given day of December 2026.
function seenOn(day: number, code: string, tier: string, points: number): Sighting {
	return {
		id: crypto.randomUUID(),
		code,
		tier,
		points,
		seenAt: new Date(Date.UTC(2026, 11, day)),
		thumbnail: "data:image/jpeg;base64,Y3JvcA==",
	};
}

let groups = groupByAirport([
	seenOn(5, "EDI", "Major hub", 10),
	seenOn(4, "JRA", "Heliport", 500),
	seenOn(3, "EDI", "Major hub", 10),
	seenOn(2, "BRR", "Regional", 50),
	seenOn(1, "EDI", "Major hub", 10),
	seenOn(1, "TRE", "Regional", 50),
]);

let codes = (list: { code: string }[]) => list.map((group) => group.code);

it("sorts the rarest airports first, the most recently seen first within a tier", () => {
	expect(codes(sortAirports(groups, "rarest"))).toEqual(["JRA", "BRR", "TRE", "EDI"]);
});

it("sorts the most recently seen airports first", () => {
	expect(codes(sortAirports(groups, "recent"))).toEqual(["EDI", "JRA", "BRR", "TRE"]);
});

it("sorts the most often seen airports first", () => {
	expect(codes(sortAirports(groups, "most-seen"))).toEqual(["EDI", "JRA", "BRR", "TRE"]);
});

it("sorts airports by code", () => {
	expect(codes(sortAirports(groups, "a-z"))).toEqual(["BRR", "EDI", "JRA", "TRE"]);
});

let known: Record<string, Airport> = {
	EDI: airport("EDI", "Edinburgh Airport", "Ingliston, Edinburgh", "GB"),
	JRA: airport("JRA", "West 30th Street Heliport", "New York", "US"),
	BRR: airport("BRR", "Barra Airport", "Eoligarry, Eilean Siar", "GB"),
	TRE: airport("TRE", "Tiree Airport", undefined, "GB"),
};
let find = (code: string) => known[code];

it.each([
	["a code", "jra", ["JRA"]],
	["an airport's name", "barra", ["BRR"]],
	["a place", "new york", ["JRA"]],
	["a country", "united kingdom", ["EDI", "BRR", "TRE"]],
	["nothing, which finds every airport", "  ", ["EDI", "JRA", "BRR", "TRE"]],
	["something no airport has", "paris", []],
])("finds airports by %s", (_, query, found) => {
	expect(codes(findAirports(groups, find, query))).toEqual(found);
});

it("splits airports into their tiers, keeping their order", () => {
	let tiers = byTier(sortAirports(groups, "rarest"));
	expect(tiers.map(({ tier, points, airports }) => [tier, points, codes(airports)])).toEqual([
		["Heliport", 500, ["JRA"]],
		["Regional", 50, ["BRR", "TRE"]],
		["Major hub", 10, ["EDI"]],
	]);
});

function airport(code: string, name: string, city: string | undefined, country: string): Airport {
	return {
		code,
		ident: code,
		name,
		...(city && { city }),
		country,
		type: "large_airport",
		scheduled: true,
		lat: 0,
		lon: 0,
	};
}
