export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
export type Box = Point & Size;

// Turns a drag across the photo as shown on screen (points relative to its top-left corner, in
// CSS pixels) into the box it covers in the photo's own pixels. The drag can go either way, and
// stops at the photo's edges. The box's edges are rounded to whole pixels.
export function dragToBox(start: Point, end: Point, shown: Size, photo: Size): Box {
	let toPhotoX = (x: number) => Math.round((clamp(x, shown.width) * photo.width) / shown.width);
	let toPhotoY = (y: number) => Math.round((clamp(y, shown.height) * photo.height) / shown.height);
	let left = toPhotoX(Math.min(start.x, end.x));
	let right = toPhotoX(Math.max(start.x, end.x));
	let top = toPhotoY(Math.min(start.y, end.y));
	let bottom = toPhotoY(Math.max(start.y, end.y));
	return { x: left, y: top, width: right - left, height: bottom - top };
}

function clamp(value: number, max: number) {
	return Math.min(Math.max(value, 0), max);
}
