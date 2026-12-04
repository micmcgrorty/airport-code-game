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
