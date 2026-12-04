import { useRef, useState, type PointerEvent } from "react";

import type { ImageFile } from "../app/turn.ts";
import { dragToBox, type Point, type Size } from "./crop-box.ts";
import { cropImage } from "./crop-image.ts";
import buttons from "../app/buttons.module.css";
import styles from "./crop-screen.module.css";
import { TurnProgress } from "./turn-progress.tsx";

// A drag across the photo, in CSS pixels relative to the photo as shown.
type Drag = { start: Point; end: Point; shown: Size };

// Smaller than this on screen and it's a tap, not a box.
const MIN_BOX = 12;

// Where a pointer is, relative to the drag surface (and so to the photo as shown).
function pointAt(event: PointerEvent<HTMLDivElement>): Point {
	let rect = event.currentTarget.getBoundingClientRect();
	return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

export function CropScreen({
	photo,
	onCrop,
	onRetake,
}: {
	photo: ImageFile;
	onCrop: (crop: Blob) => void;
	onRetake: () => void;
}) {
	let image = useRef<HTMLImageElement>(null);
	let [drag, setDrag] = useState<Drag>();
	let [dragging, setDragging] = useState(false);
	// Set while the crop is being cut out of the photo, so the tap shows at once.
	let [cutting, setCutting] = useState(false);

	// The box as drawn on screen.
	let box = drag && dragToBox(drag.start, drag.end, drag.shown, drag.shown);
	let canCrop =
		!dragging && !cutting && box !== undefined && box.width >= MIN_BOX && box.height >= MIN_BOX;

	async function crop() {
		let img = image.current;
		if (!drag || !img) return;
		let natural = { width: img.naturalWidth, height: img.naturalHeight };
		setCutting(true);
		try {
			onCrop(await cropImage(photo.blob, dragToBox(drag.start, drag.end, drag.shown, natural)));
		} finally {
			setCutting(false);
		}
	}

	return (
		<section className={styles.screen}>
			<TurnProgress step="Crop" />
			<div>
				<h2 className={styles.title}>Box the three letters</h2>
				<p className={styles.hint}>
					Drag a tight box around them. The tighter the box, the better the read.
				</p>
			</div>
			<div className={styles.stage}>
				<div className={styles.frame}>
					<img ref={image} className={styles.photo} src={photo.url} alt="What you snapped" />
					<div
						className={styles.surface}
						onPointerDown={(event) => {
							event.currentTarget.setPointerCapture(event.pointerId);
							let rect = event.currentTarget.getBoundingClientRect();
							let point = pointAt(event);
							setDrag({
								start: point,
								end: point,
								shown: { width: rect.width, height: rect.height },
							});
							setDragging(true);
						}}
						onPointerMove={(event) => {
							if (!dragging) return;
							let end = pointAt(event);
							setDrag((current) => current && { ...current, end });
						}}
						onPointerUp={() => setDragging(false)}
						onPointerCancel={() => setDragging(false)}
					>
						{box && (
							<div
								className={styles.box}
								style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
							>
								<span className={styles.handle} />
								<span className={styles.handle} />
								<span className={styles.handle} />
								<span className={styles.handle} />
							</div>
						)}
					</div>
				</div>
			</div>
			<button
				type="button"
				className={buttons.primary}
				disabled={!canCrop}
				aria-busy={cutting}
				onClick={crop}
			>
				{cutting ? "Reading…" : "Read the letters"}
			</button>
			<button type="button" className={buttons.secondary} onClick={onRetake}>
				Retake photo
			</button>
		</section>
	);
}
