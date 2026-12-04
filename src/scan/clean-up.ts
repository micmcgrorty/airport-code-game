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

// Makes every pixel black or white, split at the brightness that best separates the crop's dark
// pixels from its light ones (Otsu's method). Letters on a coloured label, which grey alone leaves
// as light on mid-grey, come out as clean shapes.
export function blackAndWhite(grey: Grey): Grey {
	let counts = new Uint32Array(256);
	for (let value of grey.values) counts[value]++;
	let total = grey.values.length;
	let sum = counts.reduce((acc, count, value) => acc + count * value, 0);

	let threshold = 0;
	let best = -1;
	let darkCount = 0;
	let darkSum = 0;
	for (let value = 0; value < 255; value++) {
		darkCount += counts[value];
		darkSum += value * counts[value];
		let lightCount = total - darkCount;
		if (darkCount === 0 || lightCount === 0) continue;
		let gap = darkSum / darkCount - (sum - darkSum) / lightCount;
		let separation = darkCount * lightCount * gap * gap;
		if (separation > best) {
			best = separation;
			threshold = value;
		}
	}
	return { ...grey, values: grey.values.map((value) => (value > threshold ? 255 : 0)) };
}

// Tesseract reads dark text on a light background best. The player boxes the letters, so the
// crop's edge is background: if it's mostly dark, the letters are light, so flip it.
export function darkTextOnLight(grey: Grey): Grey {
	let { width, height, values } = grey;
	let edge = 0;
	let count = 0;
	for (let x = 0; x < width; x++) {
		edge += values[x] + values[(height - 1) * width + x];
		count += 2;
	}
	for (let y = 0; y < height; y++) {
		edge += values[y * width] + values[y * width + width - 1];
		count += 2;
	}
	if (edge / count >= 128) return grey;
	return { ...grey, values: grey.values.map((value) => 255 - value) };
}

// How far dark letters on light lean, as pixels across per pixel up: positive leans right, as
// italics do. Tesseract misreads slanted letters, so unslant stands them up. Tries leans up to 30°
// either way and picks the one that lines the most dark pixels up in columns, as upright strokes are.
export function findSlant(grey: Grey): number {
	let best = { slant: 0, score: uprightness(grey) };
	for (let degrees = 2; degrees <= 30; degrees += 2) {
		for (let slant of [Math.tan((degrees * Math.PI) / 180), -Math.tan((degrees * Math.PI) / 180)]) {
			let score = uprightness(unslant(grey, slant));
			if (score > best.score) best = { slant, score };
		}
	}
	return best.slant;
}

// Higher the more the dark pixels pile up in the same columns.
function uprightness({ width, height, values }: Grey): number {
	let score = 0;
	for (let x = 0; x < width; x++) {
		let dark = 0;
		for (let y = 0; y < height; y++) if (values[y * width + x] < 128) dark++;
		score += dark * dark;
	}
	return score;
}

// Shears letters that lean by slant (as findSlant measures it) upright, sliding each row sideways
// and filling the gaps with white. Rows move by fractions of a pixel, blended, so edges stay smooth.
export function unslant(grey: Grey, slant: number): Grey {
	if (slant === 0) return grey;
	let height = grey.height;
	let extra = Math.ceil(Math.abs(slant) * (height - 1));
	let width = grey.width + extra;
	let values = new Uint8ClampedArray(width * height);
	for (let y = 0; y < height; y++) {
		// How far right this row moves: the bottom row most for letters leaning right, the top row
		// most for letters leaning left.
		let rowsUp = height - 1 - y;
		let shift = slant > 0 ? extra - slant * rowsUp : -slant * rowsUp;
		for (let x = 0; x < width; x++) {
			let from = x - shift;
			let left = Math.floor(from);
			let a = pixelAt(grey, left, y);
			values[y * width + x] = a + (pixelAt(grey, left + 1, y) - a) * (from - left);
		}
	}
	return { width, height, values };
}

// The pixel at (x, y), or white outside the image.
function pixelAt({ width, values }: Grey, x: number, y: number): number {
	return x >= 0 && x < width ? values[y * width + x] : 255;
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
