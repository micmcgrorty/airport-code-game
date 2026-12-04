import { createStore, set, values, type UseStore } from "idb-keyval";

import type { Sighting, SightingStorage } from "./sightings.ts";

// Keeps sightings on the device in IndexedDB, one entry per sighting keyed by its id.
// IndexedDB stores Dates and Blobs as they are, so sightings need no conversion.
export function idbStorage(): SightingStorage {
	let store: UseStore | undefined;
	// Opens the database on first use, not on import.
	let sightings = () => (store ??= createStore("airport-code-hunt", "sightings"));
	return {
		save: (sighting) => set(sighting.id, sighting, sightings()),
		loadAll: () => values<Sighting>(sightings()),
	};
}
