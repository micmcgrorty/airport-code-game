import { expect, it } from "vite-plus/test";

import { startTurn, turnReducer } from "./turn.ts";

let photo = { blob: new Blob(["photo"], { type: "image/jpeg" }), url: "blob:photo" };

it("moves on to cropping once a photo is taken", () => {
	expect(turnReducer(startTurn(), { type: "photo-taken", photo })).toEqual({
		stage: "cropping",
		photo,
	});
});

it("goes back to snapping when the player retakes the photo", () => {
	let cropping = turnReducer(startTurn(), { type: "photo-taken", photo });
	expect(turnReducer(cropping, { type: "retake" })).toEqual({ stage: "snapping" });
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
		guess: { kind: "code", code: "EDI" },
	});
});
