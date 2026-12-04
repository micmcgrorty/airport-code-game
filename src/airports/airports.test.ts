import { expect, it } from "vite-plus/test";

import { countryName, fetchAirports } from "./airports.ts";

// Answers like the server does for /airports.json, with a two-airport file.
function serve(file: unknown, status = 200): typeof fetch {
	return async () => Response.json(file, { status });
}

let file = {
	EDI: {
		ident: "EGPH",
		name: "Edinburgh Airport",
		city: "Ingliston, Edinburgh",
		country: "GB",
		type: "large_airport",
		scheduled: true,
		lat: 55.9501,
		lon: -3.3723,
	},
	BRR: {
		ident: "EGPR",
		name: "Barra Airport",
		city: "Eoligarry, Eilean Siar",
		country: "GB",
		type: "medium_airport",
		scheduled: true,
		lat: 57.0228,
		lon: -7.4431,
	},
};

it("finds an airport by its code", async () => {
	let airports = await fetchAirports(serve(file));
	expect(airports.find("EDI")).toMatchObject({ code: "EDI", name: "Edinburgh Airport" });
});

it("finds nothing for a code that isn't an airport", async () => {
	let airports = await fetchAirports(serve(file));
	expect(airports.find("QQQ")).toBeUndefined();
});

it("fails when the file can't be fetched, rather than finding no airports", async () => {
	await expect(fetchAirports(serve("Not found", 404))).rejects.toThrow(
		"Couldn't load the airports (HTTP 404)",
	);
});

it("names an airport's country in British English", () => {
	expect(countryName("GB")).toBe("United Kingdom");
	expect(countryName("US")).toBe("United States");
});
