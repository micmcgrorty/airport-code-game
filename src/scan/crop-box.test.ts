import { expect, it } from "vite-plus/test";

import { dragToBox } from "./crop-box.ts";

// A 1200×900 photo shown at 600×450: every on-screen pixel is two photo pixels.
let shown = { width: 600, height: 450 };
let photo = { width: 1200, height: 900 };

it("turns a drag on the shown photo into a box in the photo's pixels", () => {
	expect(dragToBox({ x: 100, y: 50 }, { x: 250, y: 120 }, shown, photo)).toEqual({
		x: 200,
		y: 100,
		width: 300,
		height: 140,
	});
});

it("gives the same box whichever way the player drags", () => {
	expect(dragToBox({ x: 250, y: 120 }, { x: 100, y: 50 }, shown, photo)).toEqual({
		x: 200,
		y: 100,
		width: 300,
		height: 140,
	});
});

it("stops the box at the photo's edges when the drag goes past them", () => {
	expect(dragToBox({ x: 500, y: 400 }, { x: 700, y: 520 }, shown, photo)).toEqual({
		x: 1000,
		y: 800,
		width: 200,
		height: 100,
	});
	expect(dragToBox({ x: -30, y: -10 }, { x: 50, y: 40 }, shown, photo)).toEqual({
		x: 0,
		y: 0,
		width: 100,
		height: 80,
	});
});

it("rounds the box to whole photo pixels", () => {
	let thirds = { width: 300, height: 300 };
	let photoOf1000 = { width: 1000, height: 1000 };
	expect(dragToBox({ x: 10, y: 10 }, { x: 20, y: 20 }, thirds, photoOf1000)).toEqual({
		x: 33,
		y: 33,
		width: 34,
		height: 34,
	});
});
