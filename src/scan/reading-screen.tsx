import buttons from "../app/buttons.module.css";
import type { ImageFile } from "../app/turn.ts";
import styles from "./reading-screen.module.css";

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
			<img className={styles.crop} src={crop.url} alt="Your crop" />
			{cleaned && (
				<img className={styles.crop} src={cleaned.url} alt="Your crop, cleaned up for reading" />
			)}
			{failed ? (
				<>
					<p role="alert">Couldn't load the text reader. Check your connection and try again.</p>
					<button type="button" className={buttons.primary} onClick={onTryAgain}>
						Try again
					</button>
					<button type="button" className={buttons.secondary} onClick={onStartOver}>
						Start over
					</button>
				</>
			) : (
				<p>Reading the letters…</p>
			)}
		</section>
	);
}
