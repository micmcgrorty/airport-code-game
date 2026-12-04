import { useReducer } from "react";

import { ConfirmScreen } from "../scan/confirm-screen.tsx";
import { CropScreen } from "../scan/crop-screen.tsx";
import { readLetters, startReader } from "../scan/ocr.ts";
import { prepareCrop } from "../scan/prepare-crop.ts";
import { ReadingScreen } from "../scan/reading-screen.tsx";
import { SnapButton } from "../scan/snap-button.tsx";
import styles from "./app.module.css";
import { startTurn, turnReducer } from "./turn.ts";

export function App() {
	let [turn, dispatch] = useReducer(turnReducer, undefined, startTurn);

	return (
		<main className={styles.page}>
			<header className={styles.header}>
				<h1>Airport Code Hunt</h1>
				<p>Spot three letters in the wild that make an airport code.</p>
			</header>
			{turn.stage === "snapping" && (
				<SnapButton
					onPhoto={(photo) => {
						dispatch({ type: "photo-taken", photo });
						// Loads the text reader while the player crops. A failure shows when they read.
						startReader().catch(() => {});
					}}
				/>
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
					onRetake={() => {
						URL.revokeObjectURL(turn.photo.url);
						dispatch({ type: "retake" });
					}}
				/>
			)}
			{turn.stage === "reading" && <ReadingScreen crop={turn.crop} cleaned={turn.cleaned} />}
			{turn.stage === "confirming" && <ConfirmScreen guess={turn.guess} />}
		</main>
	);
}
