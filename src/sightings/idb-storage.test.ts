import { IDBFactory } from "fake-indexeddb";
import { beforeEach, expect, it } from "vite-plus/test";

import type { Airport } from "../airports/airports.ts";
import { idbStorage } from "./idb-storage.ts";
import { createSightings, type Sighting } from "./sightings.ts";

// Each test gets a device with nothing stored.
beforeEach(() => {
	globalThis.indexedDB = new IDBFactory();
});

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

let thumbnail = "data:image/jpeg;base64,Y3JvcA==";

function sighting(code: string, points: number, seenAt: string): Sighting {
	return {
		id: crypto.randomUUID(),
		code,
		tier: "Any",
		points,
		seenAt: new Date(seenAt),
		thumbnail,
	};
}

// Stores sightings the way the app did before it kept summaries: idb-keyval's one object store,
// in version 1 of the database, one entry per sighting keyed by its id.
async function storeTheOldWay(sightings: Sighting[]) {
	let db = await new Promise<IDBDatabase>((resolve, reject) => {
		let request = indexedDB.open("airport-code-hunt");
		request.addEventListener("upgradeneeded", () => request.result.createObjectStore("sightings"));
		request.addEventListener("success", () => resolve(request.result));
		request.addEventListener("error", () => reject(request.error));
	});
	let transaction = db.transaction("sightings", "readwrite");
	for (let each of sightings) transaction.objectStore("sightings").put(each, each.id);
	await new Promise((resolve) => transaction.addEventListener("complete", resolve));
	db.close();
}

it("has no airports on a new device", async () => {
	expect(await idbStorage().loadSummaries()).toEqual([]);
});

it("keeps each airport's summary on the device", async () => {
	let times = ["2026-12-01T09:00:00Z", "2026-12-02T09:00:00Z"];
	let sightings = createSightings(idbStorage(), () => new Date(times.shift()!));
	await sightings.record(edinburgh, thumbnail);
	let latest = await sightings.record(edinburgh, thumbnail);

	// Read back by a new connection, as on the app's next start.
	expect(await idbStorage().loadSummaries()).toEqual([
		{ code: "EDI", count: 2, points: 20, latest },
	]);
});

it("builds the summaries from sightings stored before there were any", async () => {
	let old = [
		sighting("EDI", 10, "2026-11-01T09:00:00Z"),
		sighting("BRR", 50, "2026-11-02T09:00:00Z"),
		sighting("EDI", 10, "2026-11-03T09:00:00Z"),
	];
	await storeTheOldWay(old);

	let summaries = await idbStorage().loadSummaries();
	expect(summaries.toSorted((a, b) => a.code.localeCompare(b.code))).toEqual([
		{ code: "BRR", count: 1, points: 50, latest: old[1] },
		{ code: "EDI", count: 2, points: 20, latest: old[2] },
	]);
});

it("adds new sightings to the summaries it built", async () => {
	await storeTheOldWay([sighting("EDI", 10, "2026-11-01T09:00:00Z")]);

	let sightings = createSightings(idbStorage(), () => new Date("2026-12-04T09:00:00Z"));
	let latest = await sightings.record(edinburgh, thumbnail);

	expect(await idbStorage().loadSummaries()).toEqual([
		{ code: "EDI", count: 2, points: 20, latest },
	]);
});
