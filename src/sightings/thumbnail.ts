// Sightings keep a small copy of the crop: a JPEG of about 10 KB, instead of the full-resolution
// PNG. It's a data URL, so the collection can show it without managing object URLs.
const HEIGHT = 120;

export async function makeThumbnail(crop: Blob): Promise<string> {
	let bitmap = await createImageBitmap(crop);
	let scale = Math.min(1, HEIGHT / bitmap.height);
	let width = Math.max(1, Math.round(bitmap.width * scale));
	let height = Math.max(1, Math.round(bitmap.height * scale));
	let canvas = new OffscreenCanvas(width, height);
	let context = canvas.getContext("2d")!;
	context.imageSmoothingQuality = "high";
	context.drawImage(bitmap, 0, 0, width, height);
	bitmap.close();
	let jpeg = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.8 });
	return new Promise((resolve, reject) => {
		let reader = new FileReader();
		reader.addEventListener("load", () =>
			typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("No data URL")),
		);
		reader.addEventListener("error", () => reject(reader.error));
		reader.readAsDataURL(jpeg);
	});
}
