// The crop's pixels as canvas gives them: RGBA, four bytes per pixel. ImageData fits this.
export type Pixels = { width: number; height: number; data: Uint8ClampedArray };

// One brightness byte per pixel, 0 black to 255 white.
export type Grey = { width: number; height: number; values: Uint8ClampedArray };

// Brightness by the Rec. 601 weights: green looks brightest, blue darkest.
export function toGrey({ width, height, data }: Pixels): Grey {
	let values = new Uint8ClampedArray(width * height);
	for (let i = 0; i < values.length; i++) {
		values[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
	}
	return { width, height, values };
}

// Spreads the brightness out to the full range, so faint or washed-out letters stand out.
export function stretchContrast(grey: Grey): Grey {
	let min = 255;
	let max = 0;
	for (let value of grey.values) {
		min = Math.min(min, value);
		max = Math.max(max, value);
	}
	if (max === min) return grey;
	let range = max - min;
	return { ...grey, values: grey.values.map((value) => Math.round(((value - min) * 255) / range)) };
}

// Tesseract reads dark text on a light background best. A tight crop is mostly background, so if
// the middle brightness is dark, the background is dark and the letters light: flip it.
export function darkTextOnLight(grey: Grey): Grey {
	let median = grey.values.toSorted()[Math.floor(grey.values.length / 2)];
	if (median >= 128) return grey;
	return { ...grey, values: grey.values.map((value) => 255 - value) };
}

// Tesseract misreads letters that touch the image's edge, so surround the crop with white.
export function addMargin(grey: Grey, margin: number): Grey {
	let width = grey.width + margin * 2;
	let height = grey.height + margin * 2;
	let values = new Uint8ClampedArray(width * height).fill(255);
	for (let y = 0; y < grey.height; y++) {
		let from = y * grey.width;
		values.set(grey.values.subarray(from, from + grey.width), (y + margin) * width + margin);
	}
	return { width, height, values };
}
