// Sightings keep a small copy of the crop: about 10 KB, instead of the full-resolution PNG.
const HEIGHT = 120;

export async function makeThumbnail(crop: Blob): Promise<Blob> {
	let bitmap = await createImageBitmap(crop);
	let scale = Math.min(1, HEIGHT / bitmap.height);
	let width = Math.max(1, Math.round(bitmap.width * scale));
	let height = Math.max(1, Math.round(bitmap.height * scale));
	let canvas = new OffscreenCanvas(width, height);
	let context = canvas.getContext("2d")!;
	context.imageSmoothingQuality = "high";
	context.drawImage(bitmap, 0, 0, width, height);
	bitmap.close();
	return canvas.convertToBlob({ type: "image/jpeg", quality: 0.8 });
}
