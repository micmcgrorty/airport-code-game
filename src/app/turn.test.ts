import { expect, it } from "vite-plus/test";

import { startTurn, turnReducer } from "./turn.ts";

let photo = { blob: new Blob(["photo"], { type: "image/jpeg" }), url: "blob:photo" };

it("moves on to cropping once a photo is taken", () => {
	expect(turnReducer(startTurn(), { type: "photo-taken", photo })).toEqual({
		stage: "cropping",
		photo,
	});
});

it("goes back to snapping when the player starts over", () => {
	let cropping = turnReducer(startTurn(), { type: "photo-taken", photo });
	expect(turnReducer(cropping, { type: "start-over" })).toEqual({ stage: "snapping" });
});

it("moves on to reading the letters once the photo is cropped", () => {
	let crop = { blob: new Blob(["crop"], { type: "image/jpeg" }), url: "blob:crop" };
	let cropping = turnReducer(startTurn(), { type: "photo-taken", photo });
	expect(turnReducer(cropping, { type: "cropped", crop })).toEqual({
		stage: "reading",
		photo,
		crop,
	});
});

it("keeps the cleaned-up crop while reading", () => {
	let crop = { blob: new Blob(["crop"]), url: "blob:crop" };
	let cleaned = { blob: new Blob(["cleaned"]), url: "blob:cleaned" };
	let reading = turnReducer(turnReducer(startTurn(), { type: "photo-taken", photo }), {
		type: "cropped",
		crop,
	});
	expect(turnReducer(reading, { type: "cleaned", cleaned })).toEqual({
		stage: "reading",
		photo,
		crop,
		cleaned,
	});
});

it("ignores a cleaned-up crop that arrives after the player has moved on", () => {
	let cleaned = { blob: new Blob(["cleaned"]), url: "blob:cleaned" };
	expect(turnReducer(startTurn(), { type: "cleaned", cleaned })).toEqual({ stage: "snapping" });
});

it("moves on to confirming with what the letters were read as", () => {
	let crop = { blob: new Blob(["crop"]), url: "blob:crop" };
	let reading = turnReducer(turnReducer(startTurn(), { type: "photo-taken", photo }), {
		type: "cropped",
		crop,
	});
	expect(turnReducer(reading, { type: "read", text: "EDI\n" })).toEqual({
		stage: "confirming",
		photo,
		crop,
		letters: ["E", "D", "I"],
	});
});

// A turn that has read the given text from the photo.
function readAs(text: string) {
	let crop = { blob: new Blob(["crop"]), url: "blob:crop" };
	let reading = turnReducer(turnReducer(startTurn(), { type: "photo-taken", photo }), {
		type: "cropped",
		crop,
	});
	return turnReducer(reading, { type: "read", text });
}

it("says why the letters read don't count, rather than offering them to confirm", () => {
	expect(readAs("EDINBURGH")).toMatchObject({
		stage: "unreadable",
		guess: { kind: "too-long", word: "EDINBURGH" },
	});
});

it("lets the player fix a misread letter", () => {
	expect(
		turnReducer(readAs("EDI"), { type: "letter-changed", position: 2, letter: "N" }),
	).toMatchObject({ stage: "confirming", letters: ["E", "D", "N"] });
});

it("shows the score once the sighting is recorded", () => {
	let sighting = {
		id: "1",
		code: "EDI",
		tier: "Major hub",
		points: 10,
		seenAt: new Date("2026-12-04T10:00:00Z"),
		thumbnail: "data:image/jpeg;base64,dGh1bWI=",
	};
	expect(turnReducer(readAs("EDI"), { type: "recorded", sighting })).toEqual({
		stage: "scored",
		sighting,
	});
});

it("goes back to cropping the same photo when the player crops again", () => {
	expect(turnReducer(readAs("EDINBURGH"), { type: "crop-again" })).toEqual({
		stage: "cropping",
		photo,
	});
	expect(turnReducer(readAs("EDI"), { type: "crop-again" })).toEqual({ stage: "cropping", photo });
});

it("notes when reading fails, and clears it when the player tries again", () => {
	let crop = { blob: new Blob(["crop"]), url: "blob:crop" };
	let reading = turnReducer(turnReducer(startTurn(), { type: "photo-taken", photo }), {
		type: "cropped",
		crop,
	});
	let failed = turnReducer(reading, { type: "read-failed" });
	expect(failed).toEqual({ stage: "reading", photo, crop, failed: true });
	expect(turnReducer(failed, { type: "reading-again" })).toEqual({ stage: "reading", photo, crop });
});
