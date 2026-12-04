import type { Box } from "./crop-box.ts";

// The crop is cut at most this tall. Clean-up shrinks it to 96 pixels for OCR and the sighting keeps
// a 120-pixel thumbnail, so more is wasted: encoding a full-resolution crop of a phone photo as PNG
// took seconds on a phone, before the reading screen could show.
const MAX_CROP_HEIGHT = 240;

// Cuts the box out of the photo, scaled down to at most MAX_CROP_HEIGHT. PNG, so OCR reads it
// without compression artefacts. createImageBitmap applies the photo's EXIF orientation, as <img>
// does, so the box lines up with the photo the player saw.
export async function cropImage(photo: Blob, box: Box): Promise<Blob> {
	let bitmap = await createImageBitmap(photo);
	let scale = Math.min(1, MAX_CROP_HEIGHT / box.height);
	let width = Math.max(1, Math.round(box.width * scale));
	let height = Math.max(1, Math.round(box.height * scale));
	let canvas = new OffscreenCanvas(width, height);
	let context = canvas.getContext("2d")!;
	context.imageSmoothingQuality = "high";
	context.drawImage(bitmap, box.x, box.y, box.width, box.height, 0, 0, width, height);
	bitmap.close();
	return canvas.convertToBlob({ type: "image/png" });
}
