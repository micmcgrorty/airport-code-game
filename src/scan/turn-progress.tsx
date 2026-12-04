import { CheckIcon } from "../app/icons.tsx";
import styles from "./turn-progress.module.css";

const STEPS = ["Snap", "Crop", "Check"] as const;

// Where the player is in a turn: the steps done are ticked, and the current one lit.
export function TurnProgress({ step }: { step: (typeof STEPS)[number] }) {
	let current = STEPS.indexOf(step);
	return (
		<nav aria-label="Turn progress">
			<ol className={styles.steps}>
				{STEPS.map((name, index) => (
					<li
						key={name}
						className={index === current ? styles.current : styles.step}
						aria-current={index === current ? "step" : undefined}
					>
						{index < current && <CheckIcon size={12} />}
						{name}
					</li>
				))}
			</ol>
		</nav>
	);
}
