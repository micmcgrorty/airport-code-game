import { expect, it } from "vite-plus/test";

import { addMargin, darkTextOnLight, stretchContrast, toGrey, type Grey } from "./clean-up.ts";

it("turns colour pixels into their brightness", () => {
	// Red, green, blue and white, as RGBA.
	let rgba = new Uint8ClampedArray([
		255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255,
	]);
	let grey = toGrey({ width: 4, height: 1, data: rgba });
	expect({ ...grey, values: [...grey.values] }).toEqual({
		width: 4,
		height: 1,
		values: [76, 150, 29, 255],
	});
});

// A one-row grey image, and its values back as a plain array.
function row(...values: number[]): Grey {
	return { width: values.length, height: 1, values: new Uint8ClampedArray(values) };
}
function valuesOf(grey: Grey) {
	return [...grey.values];
}

it("stretches the contrast so the darkest pixel is black and the lightest white", () => {
	expect(valuesOf(stretchContrast(row(100, 150, 200)))).toEqual([0, 128, 255]);
});

it("leaves a crop of one flat colour as it is", () => {
	expect(valuesOf(stretchContrast(row(120, 120)))).toEqual([120, 120]);
});

it("flips light letters on a dark background to dark on light", () => {
	// Mostly background (20), with a little letter (230).
	expect(valuesOf(darkTextOnLight(row(20, 20, 230, 20, 20)))).toEqual([235, 235, 25, 235, 235]);
});

it("leaves dark letters on a light background as they are", () => {
	expect(valuesOf(darkTextOnLight(row(230, 230, 20, 230, 230)))).toEqual([230, 230, 20, 230, 230]);
});

it("adds a white margin all round", () => {
	let grey = addMargin({ width: 2, height: 1, values: new Uint8ClampedArray([0, 0]) }, 1);
	expect({ ...grey, values: valuesOf(grey) }).toEqual({
		width: 4,
		height: 3,
		// prettier-ignore
		values: [
			255, 255, 255, 255,
			255,   0,   0, 255,
			255, 255, 255, 255,
		],
	});
});
