export type AirportType =
	| "large_airport"
	| "medium_airport"
	| "small_airport"
	| "seaplane_base"
	| "heliport"
	| "balloonport";

// One airport, as public/airports.json describes it (see AGENTS.md), plus its code.
export type Airport = {
	code: string;
	// OurAirports' identifier, which its airport page URLs use.
	ident: string;
	name: string;
	city?: string;
	// ISO 3166-1 alpha-2 code.
	country: string;
	type: AirportType;
	scheduled: boolean;
	lat: number;
	lon: number;
};

export type Airports = {
	find(code: string): Airport | undefined;
};

type AirportsFile = Record<string, Omit<Airport, "code">>;

export async function fetchAirports(fetchFile: typeof fetch = fetch): Promise<Airports> {
	let response = await fetchFile("/airports.json");
	if (!response.ok) throw new Error(`Couldn't load the airports (HTTP ${response.status})`);
	let file: AirportsFile = await response.json();
	return {
		find(code) {
			let airport = file[code];
			return airport && { code, ...airport };
		},
	};
}

let loading: Promise<Airports> | undefined;

// The airports, fetched once and shared across the app. Components read it with use(), so a failed
// fetch is kept (and shown) until reloadAirports() is called: forgetting it straight away would
// have each render fetch again.
export function loadAirports(): Promise<Airports> {
	loading ??= fetchAirports();
	return loading;
}

// Fetches the airports again, after a failure.
export function reloadAirports(): void {
	loading = undefined;
}

let regionNames = new Intl.DisplayNames(["en-GB"], { type: "region" });

// The name of a country, from the ISO code the data uses.
export function countryName(code: string): string {
	return regionNames.of(code) ?? code;
}
