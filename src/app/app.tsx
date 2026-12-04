import { Suspense, useReducer, useState } from "react";

import { loadAirports, reloadAirports } from "../airports/airports.ts";
import { CollectionScreen } from "../collection/collection-screen.tsx";
import { Board, Score } from "../collection/collection.tsx";
import { ConfirmScreen } from "../scan/confirm-screen.tsx";
import { CropScreen } from "../scan/crop-screen.tsx";
import { scanner } from "../scan/app-scanner.ts";
import { ReadingScreen } from "../scan/reading-screen.tsx";
import { ScanError } from "../scan/scanner.ts";
import { ScoredScreen } from "../scan/scored-screen.tsx";
import { SnapButton } from "../scan/snap-button.tsx";
import { UnreadableScreen } from "../scan/unreadable-screen.tsx";
import { sightings } from "../sightings/store.ts";
import { makeThumbnail } from "../sightings/thumbnail.ts";
import styles from "./app.module.css";
import { PlaneIcon } from "./icons.tsx";
import { LoadBoundary } from "./load-boundary.tsx";
import { startTurn, turnReducer, type ImageFile, type Turn } from "./turn.ts";

const AIRPORTS_FAILED = "Couldn't load the airports. Check your connection and try again.";

export function App() {
	let [turn, dispatch] = useReducer(turnReducer, undefined, startTurn);
	// The player's collection, read again from storage after each sighting is recorded.
	let [collection, setCollection] = useState(() => sightings.byAirport());
	// Whether the player is looking through their whole collection, rather than the home screen.
	let [browsing, setBrowsing] = useState(false);

	function browse(on: boolean) {
		setBrowsing(on);
		window.scrollTo(0, 0);
	}

	function startOver() {
		releaseImages(turn);
		dispatch({ type: "start-over" });
	}

	// Cleans the crop up and reads its letters.
	async function read(crop: ImageFile) {
		try {
			let guess = await scanner.scan(crop.blob, (cleaned) =>
				dispatch({
					type: "cleaned",
					cleaned: { blob: cleaned, url: URL.createObjectURL(cleaned) },
				}),
			);
			dispatch({ type: "scanned", guess });
		} catch (error) {
			if (!(error instanceof ScanError)) throw error;
			dispatch({ type: "scan-failed", reason: error.reason });
		}
	}

	function photoTaken(photo: ImageFile) {
		dispatch({ type: "photo-taken", photo });
		window.scrollTo(0, 0);
		// Loads the text reader and the airports while the player crops. A failure shows when
		// they're needed.
		scanner.warmUp();
		loadAirports().catch(() => {});
	}

	let snap = <SnapButton onPhoto={photoTaken} />;

	return (
		<main className={styles.page}>
			<header className={styles.header}>
				<PlaneIcon />
				<h1>Airport Code Hunt</h1>
			</header>
			{turn.stage === "snapping" && browsing && (
				<LoadBoundary
					message="Couldn't load your collection. Check your connection and try again."
					onRetry={() => {
						reloadAirports();
						setCollection(sightings.byAirport());
					}}
				>
					<Suspense fallback={null}>
						<CollectionScreen list={collection} onBack={() => browse(false)} />
					</Suspense>
				</LoadBoundary>
			)}
			{turn.stage === "snapping" && !browsing && (
				<LoadBoundary
					message="Couldn't load your collection. Check your connection and try again."
					onRetry={() => {
						reloadAirports();
						setCollection(sightings.byAirport());
					}}
					alongside={snap}
				>
					<Suspense fallback={null}>
						<Score list={collection} />
					</Suspense>
					{snap}
					<Suspense fallback={null}>
						<Board list={collection} onSeeAll={() => browse(true)} />
					</Suspense>
				</LoadBoundary>
			)}
			{turn.stage === "cropping" && (
				<CropScreen
					photo={turn.photo}
					onCrop={async (crop) => {
						dispatch({ type: "cropped", crop });
						await read(crop);
					}}
					onRetake={startOver}
				/>
			)}
			{turn.stage === "reading" && (
				<ReadingScreen
					crop={turn.crop}
					cleaned={turn.cleaned}
					failed={turn.failed}
					onTryAgain={async () => {
						dispatch({ type: "reading-again" });
						await read(turn.crop);
					}}
					onStartOver={startOver}
				/>
			)}
			{turn.stage === "confirming" && (
				<LoadBoundary message={AIRPORTS_FAILED} onRetry={reloadAirports}>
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
								setCollection(sightings.byAirport());
								dispatch({ type: "recorded", sighting });
							}}
							onStartOver={startOver}
						/>
					</Suspense>
				</LoadBoundary>
			)}
			{turn.stage === "unreadable" && (
				<UnreadableScreen
					crop={turn.crop}
					reason={turn.reason}
					onCropAgain={() => dispatch({ type: "crop-again" })}
					onRetake={startOver}
				/>
			)}
			{turn.stage === "scored" && (
				<LoadBoundary message={AIRPORTS_FAILED} onRetry={reloadAirports}>
					<Suspense fallback={null}>
						<ScoredScreen
							sighting={turn.sighting}
							list={collection}
							snap={<SnapButton label="Snap another" onPhoto={photoTaken} />}
							onDone={startOver}
						/>
					</Suspense>
				</LoadBoundary>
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
