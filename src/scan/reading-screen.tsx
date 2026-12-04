import buttons from "../app/buttons.module.css";
import type { ImageFile } from "../app/turn.ts";
import styles from "./reading-screen.module.css";
import { TurnProgress } from "./turn-progress.tsx";

export function ReadingScreen({
	crop,
	cleaned,
	failed,
	onTryAgain,
	onStartOver,
}: {
	crop: ImageFile;
	cleaned?: ImageFile;
	failed?: boolean;
	onTryAgain: () => void;
	onStartOver: () => void;
}) {
	return (
		<section className={styles.screen}>
			<TurnProgress step="Check" />
			<h2 className={styles.title}>{failed ? "Couldn't read it" : "Reading the letters…"}</h2>
			<div className={styles.crops}>
				<img className={styles.crop} src={crop.url} alt="Your crop" />
				{cleaned && (
					<img className={styles.crop} src={cleaned.url} alt="Your crop, cleaned up for reading" />
				)}
			</div>
			{failed && (
				<>
					<p role="alert" className={styles.failure}>
						Couldn't load the text reader. Check your connection and try again.
					</p>
					<button type="button" className={buttons.primary} onClick={onTryAgain}>
						Try again
					</button>
					<button type="button" className={buttons.secondary} onClick={onStartOver}>
						Start over
					</button>
				</>
			)}
		</section>
	);
}
