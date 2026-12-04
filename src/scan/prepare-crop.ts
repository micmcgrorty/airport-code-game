import {
	addMargin,
	blackAndWhite,
	darkTextOnLight,
	findSlant,
	toGrey,
	unslant,
	type Grey,
} from "./clean-up.ts";

// The crop is scaled to this height before clean-up, so the letters are a size Tesseract reads well
// however close the photo was taken.
const HEIGHT = 96;
const MARGIN = 24;

// Cleans up the player's crop for OCR (see README "How a turn works"): scaled to a set height,
// black and white, dark letters on light, stood upright if they slant, with a white margin.
// Returns a PNG.
export async function prepareCrop(crop: Blob): Promise<Blob> {
	let bitmap = await createImageBitmap(crop);
	let width = Math.max(1, Math.round((bitmap.width * HEIGHT) / bitmap.height));
	let scaled = new OffscreenCanvas(width, HEIGHT);
	let context = scaled.getContext("2d", { willReadFrequently: true })!;
	context.imageSmoothingQuality = "high";
	context.drawImage(bitmap, 0, 0, width, HEIGHT);
	bitmap.close();

	let grey = toGrey(context.getImageData(0, 0, width, HEIGHT));
	let letters = darkTextOnLight(blackAndWhite(grey));
	let cleaned = addMargin(unslant(letters, findSlant(letters)), MARGIN);

	let out = new OffscreenCanvas(cleaned.width, cleaned.height);
	out.getContext("2d")!.putImageData(toImageData(cleaned), 0, 0);
	return out.convertToBlob({ type: "image/png" });
}

function toImageData({ width, height, values }: Grey): ImageData {
	let rgba = new Uint8ClampedArray(width * height * 4);
	for (let i = 0; i < values.length; i++) {
		rgba.fill(values[i], i * 4, i * 4 + 3);
		rgba[i * 4 + 3] = 255;
	}
	return new ImageData(rgba, width, height);
}
