import { expect, it } from "vite-plus/test";

import type { Airport } from "../airports/airports.ts";
import type { Guess } from "../scan/guess-code.ts";
import { ScanError, type ScanFailure } from "../scan/scanner.ts";
import type { Sighting } from "../sightings/sightings.ts";
import { createTurn } from "./turn.ts";

let photo = new Blob(["photo"]);
let crop = new Blob(["crop"]);
let cleaned = new Blob(["cleaned"]);

let edinburgh: Airport = {
	code: "EDI",
	ident: "EGPH",
	name: "Edinburgh Airport",
	city: "Edinburgh",
	country: "GB",
	type: "large_airport",
	scheduled: true,
	lat: 55.95,
	lon: -3.3725,
};

let sighting: Sighting = {
	id: "1",
	code: "EDI",
	tier: "Major hub",
	points: 10,
	seenAt: new Date("2026-12-04T10:00:00Z"),
	thumbnail: "data:image/jpeg;base64,dGh1bWI=",
};

// A promise the test settles when it chooses.
function deferred<T>() {
	let resolve!: (value: T) => void;
	let reject!: (error: unknown) => void;
	let promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

// Lets settled promises run their callbacks.
function settle() {
	return new Promise((resolve) => setTimeout(resolve));
}

// A turn with fake ports: object URLs it counts, scans and recordings the test finishes.
function setUp() {
	let live = new Set<string>();
	let made = 0;
	let warmUps = 0;
	let scans: {
		crop: Blob;
		onCleaned?: (cleaned: Blob) => void;
		finish: (guess: Guess) => Promise<void>;
		fail: (reason: ScanFailure) => Promise<void>;
	}[] = [];
	let recordings: {
		airport: Airport;
		crop: Blob;
		finish: () => Promise<void>;
		fail: () => Promise<void>;
	}[] = [];

	let turn = createTurn({
		scanner: {
			warmUp: () => {
				warmUps++;
			},
			scan: (image, onCleaned) => {
				let result = deferred<Guess>();
				scans.push({
					crop: image,
					onCleaned,
					finish: async (guess) => {
						result.resolve(guess);
						await settle();
					},
					fail: async (reason) => {
						result.reject(new ScanError(reason));
						await settle();
					},
				});
				return result.promise;
			},
		},
		images: {
			show: () => {
				let url = `blob:${++made}`;
				live.add(url);
				return url;
			},
			release: (url) => {
				live.delete(url);
			},
		},
		record: (airport, image) => {
			let result = deferred<Sighting>();
			recordings.push({
				airport,
				crop: image,
				finish: async () => {
					result.resolve(sighting);
					await settle();
				},
				fail: async () => {
					result.reject(new Error("IndexedDB is full"));
					await settle();
				},
			});
			return result.promise;
		},
	});

	return {
		turn,
		scans,
		recordings,
		// The object URLs made and not yet released.
		live: () => [...live],
		warmUps: () => warmUps,
	};
}

// A turn that has read the crop as EDI.
async function confirming() {
	let fake = setUp();
	fake.turn.takePhoto(photo);
	fake.turn.crop(crop);
	await fake.scans[0].finish({ kind: "code", code: "EDI" });
	return fake;
}

it("starts at snapping", () => {
	expect(setUp().turn.get()).toEqual({ stage: "snapping" });
});

it("moves on to cropping once a photo is taken, and warms up the reader", () => {
	let { turn, live, warmUps } = setUp();
	turn.takePhoto(photo);
	expect(turn.get()).toEqual({ stage: "cropping", photo: { blob: photo, url: "blob:1" } });
	expect(live()).toEqual(["blob:1"]);
	expect(warmUps()).toBe(1);
});

it("tells subscribers when it moves on, until they unsubscribe", () => {
	let { turn } = setUp();
	let calls = 0;
	let unsubscribe = turn.subscribe(() => calls++);
	turn.takePhoto(photo);
	unsubscribe();
	turn.startOver();
	expect(calls).toBe(1);
});

it("reads the crop, showing it cleaned up while it's read", () => {
	let { turn, scans } = setUp();
	turn.takePhoto(photo);
	turn.crop(crop);
	expect(turn.get()).toMatchObject({ stage: "reading", crop: { blob: crop } });
	expect(scans.map((scan) => scan.crop)).toEqual([crop]);

	scans[0].onCleaned?.(cleaned);
	expect(turn.get()).toMatchObject({ stage: "reading", cleaned: { blob: cleaned } });
});

it("reads the crop only once, however many times the player taps", () => {
	let { turn, scans } = setUp();
	turn.takePhoto(photo);
	turn.crop(crop);
	turn.crop(crop);
	expect(scans).toHaveLength(1);
});

it("moves on to confirming the code the crop was read as, letting go of the cleaned crop", async () => {
	let { turn, scans, live } = setUp();
	turn.takePhoto(photo);
	turn.crop(crop);
	scans[0].onCleaned?.(cleaned);
	await scans[0].finish({ kind: "code", code: "EDI" });
	expect(turn.get()).toMatchObject({ stage: "confirming", letters: ["E", "D", "I"] });
	expect(live()).toEqual(["blob:1", "blob:2"]);
});

it("says why the letters read don't count, rather than offering them to confirm", async () => {
	let { turn, scans } = setUp();
	turn.takePhoto(photo);
	turn.crop(crop);
	await scans[0].finish({ kind: "too-long", word: "EDINBURGH" });
	expect(turn.get()).toMatchObject({
		stage: "unreadable",
		reason: { kind: "too-long", word: "EDINBURGH" },
	});
});

it("says the crop couldn't be read when the scan fails on it", async () => {
	let { turn, scans } = setUp();
	turn.takePhoto(photo);
	turn.crop(crop);
	await scans[0].fail("unreadable");
	expect(turn.get()).toMatchObject({ stage: "unreadable", reason: { kind: "unreadable-crop" } });
});

it("says when the reader can't be loaded, and reads the crop again when the player tries again", async () => {
	let { turn, scans, live } = setUp();
	turn.takePhoto(photo);
	turn.crop(crop);
	scans[0].onCleaned?.(cleaned);
	await scans[0].fail("reader-unavailable");
	expect(turn.get()).toMatchObject({ stage: "reading", failed: true });

	turn.tryAgain();
	expect(turn.get()).toEqual({
		stage: "reading",
		photo: { blob: photo, url: "blob:1" },
		crop: { blob: crop, url: "blob:2" },
	});
	expect(live()).toEqual(["blob:1", "blob:2"]);
	expect(scans).toHaveLength(2);
});

it("doesn't read again unless the reader failed", () => {
	let { turn, scans } = setUp();
	turn.takePhoto(photo);
	turn.crop(crop);
	turn.tryAgain();
	expect(scans).toHaveLength(1);
});

it("drops a scan's results when the player has started over, holding no images", async () => {
	let { turn, scans, live } = setUp();
	turn.takePhoto(photo);
	turn.crop(crop);
	turn.startOver();
	scans[0].onCleaned?.(cleaned);
	await scans[0].finish({ kind: "code", code: "EDI" });
	expect(turn.get()).toEqual({ stage: "snapping" });
	expect(live()).toEqual([]);
});

it("drops a scan's results once the player has moved on to a new crop", async () => {
	let { turn, scans } = setUp();
	turn.takePhoto(photo);
	turn.crop(crop);
	turn.cropAgain();
	turn.crop(crop);
	await scans[0].finish({ kind: "too-short", word: "ED" });
	expect(turn.get()).toMatchObject({ stage: "reading" });
	await scans[1].finish({ kind: "code", code: "EDI" });
	expect(turn.get()).toMatchObject({ stage: "confirming" });
});

it("goes back to cropping the same photo, letting go of the crop", async () => {
	let { turn, scans, live } = setUp();
	turn.takePhoto(photo);
	turn.crop(crop);
	await scans[0].finish({ kind: "no-letters" });
	turn.cropAgain();
	expect(turn.get()).toEqual({ stage: "cropping", photo: { blob: photo, url: "blob:1" } });
	expect(live()).toEqual(["blob:1"]);
});

it("lets the player fix a misread letter", async () => {
	let { turn } = await confirming();
	turn.changeLetter(2, "N");
	expect(turn.get()).toMatchObject({ stage: "confirming", letters: ["E", "D", "N"] });
});

it("records the sighting from the crop, then shows its score, holding no images", async () => {
	let { turn, recordings, live } = await confirming();
	void turn.record(edinburgh);
	expect(turn.get()).toMatchObject({ stage: "confirming", recording: true });
	expect(recordings.map(({ airport, crop: image }) => [airport.code, image])).toEqual([
		["EDI", crop],
	]);

	await recordings[0].finish();
	expect(turn.get()).toEqual({ stage: "scored", sighting });
	expect(live()).toEqual([]);
});

it("records a sighting once, however many times the player taps", async () => {
	let { turn, recordings } = await confirming();
	void turn.record(edinburgh);
	void turn.record(edinburgh);
	turn.changeLetter(0, "G");
	expect(recordings).toHaveLength(1);
	expect(turn.get()).toMatchObject({ letters: ["E", "D", "I"] });
});

it("says when recording fails, and lets the player record again", async () => {
	let { turn, recordings } = await confirming();
	void turn.record(edinburgh);
	await recordings[0].fail();
	expect(turn.get()).toMatchObject({ stage: "confirming", recordFailed: true });
	expect(turn.get()).not.toHaveProperty("recording");

	void turn.record(edinburgh);
	expect(turn.get()).not.toHaveProperty("recordFailed");
	await recordings[1].finish();
	expect(turn.get()).toEqual({ stage: "scored", sighting });
});

it("starts another turn straight from the score", async () => {
	let { turn, recordings } = await confirming();
	void turn.record(edinburgh);
	await recordings[0].finish();
	turn.takePhoto(photo);
	expect(turn.get()).toMatchObject({ stage: "cropping", photo: { blob: photo } });
});

it("ignores what can't be done in the turn's stage", () => {
	let { turn, scans, recordings } = setUp();
	turn.crop(crop);
	turn.tryAgain();
	turn.cropAgain();
	turn.changeLetter(0, "E");
	void turn.record(edinburgh);
	expect(turn.get()).toEqual({ stage: "snapping" });

	turn.takePhoto(photo);
	turn.takePhoto(photo);
	expect(turn.get()).toMatchObject({ photo: { url: "blob:1" } });
	expect(scans).toHaveLength(0);
	expect(recordings).toHaveLength(0);
});
