import type { Guess } from "./guess-code.ts";
import styles from "./confirm-screen.module.css";

// The three tiles, in order. Letters can repeat ("AAA"), so a tile is known by its position.
const POSITIONS = ["first", "second", "third"] as const;

export function ConfirmScreen({ guess }: { guess: Guess }) {
	if (guess.kind !== "code") return <p>That doesn't look like a three-letter code.</p>;
	return (
		<section className={styles.screen}>
			<fieldset aria-label="Letters read" className={styles.tiles}>
				{POSITIONS.map((position, index) => (
					<span key={position} className={styles.tile}>
						{guess.code[index]}
					</span>
				))}
			</fieldset>
		</section>
	);
}
