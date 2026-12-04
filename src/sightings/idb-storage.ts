import {
	addSighting,
	type AirportSightings,
	type Sighting,
	type SightingStorage,
} from "./sightings.ts";

const DATABASE = "airport-code-hunt";
// Version 1 kept only the sightings. Version 2 adds a summary of each airport's.
const VERSION = 2;
// Every sighting, keyed by its id.
const SIGHTINGS = "sightings";
// Each airport's summary, keyed by its code.
const AIRPORTS = "airports";

// Keeps sightings on the device in IndexedDB, with each airport's summary beside them. IndexedDB
// stores Dates as they are, so sightings need no conversion.
export function idbStorage(): SightingStorage {
	let opening: Promise<IDBDatabase> | undefined;
	// Opens the database on first use, not on import, and again after it's closed or fails to open.
	function database() {
		opening ??= open(() => (opening = undefined)).catch((error: unknown) => {
			opening = undefined;
			throw error;
		});
		return opening;
	}

	return {
		async save(sighting, update) {
			let transaction = (await database()).transaction([SIGHTINGS, AIRPORTS], "readwrite");
			transaction.objectStore(SIGHTINGS).put(sighting, sighting.id);
			let airports = transaction.objectStore(AIRPORTS);
			let summary: IDBRequest<AirportSightings | undefined> = airports.get(sighting.code);
			summary.addEventListener("success", () => {
				airports.put(update(summary.result), sighting.code);
			});
			await finished(transaction);
		},

		async loadSummaries() {
			let transaction = (await database()).transaction(AIRPORTS, "readonly");
			let summaries: IDBRequest<AirportSightings[]> = transaction.objectStore(AIRPORTS).getAll();
			await finished(transaction);
			return summaries.result;
		},
	};
}

function open(onClose: () => void): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		let request = indexedDB.open(DATABASE, VERSION);
		// Runs once, before anything else can read or write, when the database is new or older.
		request.addEventListener("upgradeneeded", () => {
			let db = request.result;
			if (!db.objectStoreNames.contains(SIGHTINGS)) db.createObjectStore(SIGHTINGS);
			if (!db.objectStoreNames.contains(AIRPORTS)) {
				let sightings = request.transaction!.objectStore(SIGHTINGS);
				summarise(sightings, db.createObjectStore(AIRPORTS));
			}
		});
		request.addEventListener("success", () => {
			let db = request.result;
			// Lets a newer version of the app, open in another tab, upgrade the database.
			db.addEventListener("versionchange", () => {
				db.close();
				onClose();
			});
			resolve(db);
		});
		request.addEventListener("error", () => reject(request.error));
	});
}

// Builds each airport's summary from the sightings stored before there were summaries. It reads
// one sighting at a time, so it never holds every thumbnail at once.
function summarise(sightings: IDBObjectStore, airports: IDBObjectStore) {
	let summaries = new Map<string, AirportSightings>();
	let cursor = sightings.openCursor();
	cursor.addEventListener("success", () => {
		let current = cursor.result;
		if (current) {
			let sighting: Sighting = current.value;
			summaries.set(sighting.code, addSighting(summaries.get(sighting.code), sighting));
			current.continue();
			return;
		}
		for (let [code, summary] of summaries) airports.put(summary, code);
	});
}

function finished(transaction: IDBTransaction): Promise<void> {
	return new Promise((resolve, reject) => {
		transaction.addEventListener("complete", () => resolve());
		transaction.addEventListener("error", () => reject(transaction.error));
		transaction.addEventListener("abort", () => reject(transaction.error));
	});
}
