import { Suspense, useState, useSyncExternalStore } from "react";

import { loadAirports, reloadAirports } from "../airports/airports.ts";
import { CollectionScreen } from "../collection/collection-screen.tsx";
import { Board, Score } from "../collection/collection.tsx";
import { ConfirmScreen } from "../scan/confirm-screen.tsx";
import { CropScreen } from "../scan/crop-screen.tsx";
import { scanner } from "../scan/app-scanner.ts";
import { ReadingScreen } from "../scan/reading-screen.tsx";
import { ScoredScreen } from "../scan/scored-screen.tsx";
import { SnapButton } from "../scan/snap-button.tsx";
import { UnreadableScreen } from "../scan/unreadable-screen.tsx";
import { sightings } from "../sightings/store.ts";
import { makeThumbnail } from "../sightings/thumbnail.ts";
import styles from "./app.module.css";
import { PlaneIcon } from "./icons.tsx";
import { LoadBoundary } from "./load-boundary.tsx";
import { objectUrls } from "./object-urls.ts";
import { createTurn } from "./turn.ts";

const AIRPORTS_FAILED = "Couldn't load the airports. Check your connection and try again.";

export function App() {
	// The player's collection, read again from storage after each sighting is recorded.
	let [collection, setCollection] = useState(() => sightings.byAirport());
	let [turns] = useState(() =>
		createTurn({
			scanner,
			images: objectUrls,
			async record(airport, crop) {
				let sighting = await sightings.record(airport, await makeThumbnail(crop));
				setCollection(sightings.byAirport());
				return sighting;
			},
		}),
	);
	let turn = useSyncExternalStore(turns.subscribe, turns.get);
	// Whether the player is looking through their whole collection, rather than the home screen.
	let [browsing, setBrowsing] = useState(false);

	function browse(on: boolean) {
		setBrowsing(on);
		window.scrollTo(0, 0);
	}

	function photoTaken(photo: Blob) {
		turns.takePhoto(photo);
		window.scrollTo(0, 0);
		// Loads the airports while the player crops (the turn loads the reader). A failure shows
		// when they're needed.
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
				<CropScreen photo={turn.photo} onCrop={turns.crop} onRetake={turns.startOver} />
			)}
			{turn.stage === "reading" && (
				<ReadingScreen
					crop={turn.crop}
					cleaned={turn.cleaned}
					failed={turn.failed}
					onTryAgain={turns.tryAgain}
					onStartOver={turns.startOver}
				/>
			)}
			{turn.stage === "confirming" && (
				<LoadBoundary message={AIRPORTS_FAILED} onRetry={reloadAirports}>
					<Suspense fallback={<p>Looking up the code…</p>}>
						<ConfirmScreen
							crop={turn.crop}
							letters={turn.letters}
							recording={turn.recording}
							recordFailed={turn.recordFailed}
							onLetterChange={turns.changeLetter}
							onRecord={turns.record}
							onStartOver={turns.startOver}
						/>
					</Suspense>
				</LoadBoundary>
			)}
			{turn.stage === "unreadable" && (
				<UnreadableScreen
					crop={turn.crop}
					reason={turn.reason}
					onCropAgain={turns.cropAgain}
					onRetake={turns.startOver}
				/>
			)}
			{turn.stage === "scored" && (
				<LoadBoundary message={AIRPORTS_FAILED} onRetry={reloadAirports}>
					<Suspense fallback={null}>
						<ScoredScreen
							sighting={turn.sighting}
							list={collection}
							snap={<SnapButton label="Snap another" onPhoto={photoTaken} />}
							onDone={turns.startOver}
						/>
					</Suspense>
				</LoadBoundary>
			)}
		</main>
	);
}
