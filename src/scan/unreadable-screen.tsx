import buttons from "../app/buttons.module.css";
import type { ImageFile } from "../app/turn.ts";
import { describeGuess } from "./describe-guess.ts";
import type { Guess } from "./guess-code.ts";
import styles from "./unreadable-screen.module.css";

// The letters read don't make a code: says why, rather than guessing which letters were meant.
export function UnreadableScreen({
	crop,
	guess,
	onCropAgain,
	onRetake,
}: {
	crop: ImageFile;
	guess: Exclude<Guess, { kind: "code" }>;
	onCropAgain: () => void;
	onRetake: () => void;
}) {
	return (
		<section className={styles.screen}>
			<img className={styles.crop} src={crop.url} alt="Your crop" />
			<p className={styles.reason}>{describeGuess(guess)}</p>
			<button type="button" className={buttons.primary} onClick={onCropAgain}>
				Crop again
			</button>
			<button type="button" className={buttons.secondary} onClick={onRetake}>
				Retake
			</button>
		</section>
	);
}
