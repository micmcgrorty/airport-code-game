import { Suspense, useReducer, useState } from "react";

import { loadAirports } from "../airports/airports.ts";
import { Collection } from "../collection/collection.tsx";
import { ConfirmScreen } from "../scan/confirm-screen.tsx";
import { CropScreen } from "../scan/crop-screen.tsx";
import { readLetters, startReader } from "../scan/ocr.ts";
import { prepareCrop } from "../scan/prepare-crop.ts";
import { ReadingScreen } from "../scan/reading-screen.tsx";
import { ScoredScreen } from "../scan/scored-screen.tsx";
import { SnapButton } from "../scan/snap-button.tsx";
import { sightings } from "../sightings/store.ts";
import { makeThumbnail } from "../sightings/thumbnail.ts";
import styles from "./app.module.css";
import { startTurn, turnReducer, type Turn } from "./turn.ts";

export function App() {
	let [turn, dispatch] = useReducer(turnReducer, undefined, startTurn);
	// The player's sightings, read again from storage after each one is recorded.
	let [collection, setCollection] = useState(() => sightings.list());

	function startOver() {
		releaseImages(turn);
		dispatch({ type: "start-over" });
	}

	return (
		<main className={styles.page}>
			<header className={styles.header}>
				<h1>Airport Code Hunt</h1>
				<p>Spot three letters in the wild that make an airport code.</p>
			</header>
			{turn.stage === "snapping" && (
				<>
					<SnapButton
						onPhoto={(photo) => {
							dispatch({ type: "photo-taken", photo });
							// Loads the text reader and the airports while the player crops. A failure shows
							// when they're needed.
							startReader().catch(() => {});
							loadAirports().catch(() => {});
						}}
					/>
					<Suspense fallback={null}>
						<Collection list={collection} />
					</Suspense>
				</>
			)}
			{turn.stage === "cropping" && (
				<CropScreen
					photo={turn.photo}
					onCrop={async (crop) => {
						dispatch({ type: "cropped", crop });
						let cleaned = await prepareCrop(crop.blob);
						dispatch({
							type: "cleaned",
							cleaned: { blob: cleaned, url: URL.createObjectURL(cleaned) },
						});
						dispatch({ type: "read", text: await readLetters(cleaned) });
					}}
					onRetake={startOver}
				/>
			)}
			{turn.stage === "reading" && <ReadingScreen crop={turn.crop} cleaned={turn.cleaned} />}
			{turn.stage === "confirming" && (
				<Suspense fallback={<p>Looking up the code…</p>}>
					<ConfirmScreen
						crop={turn.crop}
						letters={turn.letters}
						onLetterChange={(position, letter) =>
							dispatch({ type: "letter-changed", position, letter })
						}
						onRecord={async (airport) => {
							let sighting = await sightings.record(airport, await makeThumbnail(turn.crop.blob));
							releaseImages(turn);
							setCollection(sightings.list());
							dispatch({ type: "recorded", sighting });
						}}
						onStartOver={startOver}
					/>
				</Suspense>
			)}
			{turn.stage === "unreadable" && (
				<section>
					<p>That doesn't look like a three-letter code.</p>
					<button type="button" onClick={startOver}>
						Start over
					</button>
				</section>
			)}
			{turn.stage === "scored" && (
				<Suspense fallback={null}>
					<ScoredScreen sighting={turn.sighting} onNext={startOver} />
				</Suspense>
			)}
		</main>
	);
}

// Frees the memory behind a turn's object URLs once nothing shows them.
function releaseImages(turn: Turn) {
	let images = [
		"photo" in turn ? turn.photo : undefined,
		"crop" in turn ? turn.crop : undefined,
		"cleaned" in turn ? turn.cleaned : undefined,
	];
	for (let image of images) if (image) URL.revokeObjectURL(image.url);
}
