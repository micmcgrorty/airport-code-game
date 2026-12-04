import { expect, it } from "vite-plus/test";

import {
	addMargin,
	blackAndWhite,
	darkTextOnLight,
	findSlant,
	toGrey,
	unslant,
	type Grey,
} from "./clean-up.ts";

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

// A grey image from rows of values, and its rows back as plain arrays.
function image(...rows: number[][]): Grey {
	return { width: rows[0].length, height: rows.length, values: new Uint8ClampedArray(rows.flat()) };
}
function rowsOf({ width, values }: Grey) {
	let rows: number[][] = [];
	for (let i = 0; i < values.length; i += width) rows.push([...values.subarray(i, i + width)]);
	return rows;
}

// A white image with a black stroke one pixel wide, `lean` pixels further right each row up.
function stroke(lean: number): Grey {
	let width = 40;
	let height = 20;
	let values = new Uint8ClampedArray(width * height).fill(255);
	for (let y = 0; y < height; y++) values[y * width + 10 + Math.round(lean * (height - 1 - y))] = 0;
	return { width, height, values };
}

// The columns that have a black pixel in them.
function darkColumns({ width, values }: Grey) {
	let columns = new Set<number>();
	values.forEach((value, i) => {
		if (value < 128) columns.add(i % width);
	});
	return columns.size;
}

it("splits the crop into black and white between its dark and light pixels", () => {
	expect(rowsOf(blackAndWhite(image([10, 30, 20, 140, 160, 150])))).toEqual([
		[0, 0, 0, 255, 255, 255],
	]);
});

it("keeps light letters on a mid-tone label apart from the label", () => {
	// White letters (250) on orange, which is mid-grey (150).
	expect(rowsOf(blackAndWhite(image([150, 150, 250, 250, 150, 150])))).toEqual([
		[0, 0, 255, 255, 0, 0],
	]);
});

it("flips light letters on a dark background to dark on light", () => {
	let flipped = darkTextOnLight(image([0, 0, 0, 0], [0, 255, 255, 0], [0, 0, 0, 0]));
	expect(rowsOf(flipped)).toEqual([
		[255, 255, 255, 255],
		[255, 0, 0, 255],
		[255, 255, 255, 255],
	]);
});

it("leaves dark letters on a light background as they are", () => {
	let letters = image([255, 255, 255], [255, 0, 255], [255, 255, 255]);
	expect(darkTextOnLight(letters)).toBe(letters);
});

it("goes by the crop's edge, however much of the crop the letters fill", () => {
	// Bold dark letters filling most of a tight crop, on a light edge.
	let letters = image([255, 255, 255, 255], [255, 0, 0, 255], [255, 0, 0, 255], [255, 0, 0, 255]);
	expect(darkTextOnLight(letters)).toBe(letters);
});

it("finds no slant in upright letters", () => {
	expect(findSlant(stroke(0))).toBe(0);
});

it("finds the slant of letters leaning right, as italics do", () => {
	expect(findSlant(stroke(0.5))).toBeCloseTo(0.5, 1);
});

it("finds the slant of letters leaning left", () => {
	expect(findSlant(stroke(-0.5))).toBeCloseTo(-0.5, 1);
});

it("stands slanted letters upright", () => {
	expect(darkColumns(stroke(0.5))).toBe(11);
	expect(darkColumns(unslant(stroke(0.5), 0.5))).toBe(1);
	expect(darkColumns(unslant(stroke(-0.5), -0.5))).toBe(1);
});

it("fills the space the rows slide out of with white", () => {
	// A black image, slid one pixel across over its two rows.
	expect(rowsOf(unslant(image([0, 0], [0, 0]), 1))).toEqual([
		[0, 0, 255],
		[255, 0, 0],
	]);
});

it("leaves upright letters as they are", () => {
	let letters = stroke(0);
	expect(unslant(letters, 0)).toBe(letters);
});

it("adds a white margin all round", () => {
	let grey = addMargin(image([0, 0]), 1);
	expect({ width: grey.width, height: grey.height, rows: rowsOf(grey) }).toEqual({
		width: 4,
		height: 3,
		rows: [
			[255, 255, 255, 255],
			[255, 0, 0, 255],
			[255, 255, 255, 255],
		],
	});
});
