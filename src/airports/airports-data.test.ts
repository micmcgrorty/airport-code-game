import { readFileSync } from "node:fs";

import { expect, it } from "vite-plus/test";

// The committed data file, converted by hand from OurAirports' airports.csv (see AGENTS.md).
let airports: Record<string, Record<string, unknown>> = JSON.parse(
	readFileSync(new URL("../../public/airports.json", import.meta.url), "utf8"),
);

it("keys every airport by a three-letter code", () => {
	let badCodes = Object.keys(airports).filter((code) => !/^[A-Z]{3}$/.test(code));
	expect(badCodes).toEqual([]);
});

it("has about 9,000 airports", () => {
	expect(Object.keys(airports).length).toBeGreaterThan(8500);
});

it("leaves out closed airports and keeps only known types", () => {
	let types = new Set(Object.values(airports).map((airport) => airport.type));
	let known = [
		"large_airport",
		"medium_airport",
		"small_airport",
		"seaplane_base",
		"heliport",
		"balloonport",
	];
	expect([...types].filter((type) => typeof type !== "string" || !known.includes(type))).toEqual(
		[],
	);
});

it("gives every airport a name, an OurAirports ident, a country and a position", () => {
	let incomplete = Object.entries(airports).filter(
		([, airport]) =>
			typeof airport.name !== "string" ||
			typeof airport.ident !== "string" ||
			typeof airport.country !== "string" ||
			!/^[A-Z]{2}$/.test(airport.country) ||
			typeof airport.scheduled !== "boolean" ||
			typeof airport.lat !== "number" ||
			Math.abs(airport.lat) > 90 ||
			typeof airport.lon !== "number" ||
			Math.abs(airport.lon) > 180,
	);
	expect(incomplete.map(([code]) => code)).toEqual([]);
});

it("describes Edinburgh and Barra as OurAirports does", () => {
	expect(airports.EDI).toEqual({
		ident: "EGPH",
		name: "Edinburgh Airport",
		city: "Ingliston, Edinburgh",
		country: "GB",
		type: "large_airport",
		scheduled: true,
		lat: 55.9501,
		lon: -3.3723,
	});
	expect(airports.BRR).toMatchObject({ name: "Barra Airport", type: "medium_airport" });
});
