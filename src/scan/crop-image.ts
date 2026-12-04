import type { Box } from "./crop-box.ts";

// Cuts the box out of the photo, at the photo's full resolution. PNG, so OCR reads it without
// compression artefacts. createImageBitmap applies the photo's EXIF orientation, as <img> does,
// so the box lines up with the photo the player saw.
export async function cropImage(photo: Blob, box: Box): Promise<Blob> {
	let bitmap = await createImageBitmap(photo);
	let canvas = new OffscreenCanvas(box.width, box.height);
	canvas
		.getContext("2d")!
		.drawImage(bitmap, box.x, box.y, box.width, box.height, 0, 0, box.width, box.height);
	bitmap.close();
	return canvas.convertToBlob({ type: "image/png" });
}
