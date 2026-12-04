import buttons from "../app/buttons.module.css";
import type { ImageFile } from "../app/turn.ts";
import { describeGuess, type Unreadable } from "./describe-guess.ts";
import { TurnProgress } from "./turn-progress.tsx";
import styles from "./unreadable-screen.module.css";

// The crop doesn't give a code: says why, rather than guessing which letters were meant.
export function UnreadableScreen({
	crop,
	reason,
	onCropAgain,
	onRetake,
}: {
	crop: ImageFile;
	reason: Unreadable;
	onCropAgain: () => void;
	onRetake: () => void;
}) {
	return (
		<section className={styles.screen}>
			<TurnProgress step="Check" />
			<h2 className={styles.title}>
				{reason.kind === "unreadable-crop" ? "Couldn't read it" : "That doesn't make a code"}
			</h2>
			<div className={styles.panel}>
				<img className={styles.crop} src={crop.url} alt="Your crop" />
				<p className={styles.reason}>{describeGuess(reason)}</p>
			</div>
			<button type="button" className={buttons.primary} onClick={onCropAgain}>
				Crop again
			</button>
			<button type="button" className={buttons.secondary} onClick={onRetake}>
				Retake photo
			</button>
		</section>
	);
}
