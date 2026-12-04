import styles from "./flaps.module.css";

// Text on split-flap tiles, like a departure board. The tiles are decoration: label is what a
// screen reader reads out instead ("270 points" for the tiles "270").
export function Flaps({
	text,
	label = text,
	size,
	accent = false,
}: {
	text: string;
	label?: string;
	size: "small" | "medium" | "large";
	accent?: boolean;
}) {
	let className = [styles.flaps, styles[size], accent && styles.accent].filter(Boolean).join(" ");
	return (
		<span className={className}>
			<span className="visually-hidden">{label}</span>
			{text.split("").map((character, index) => (
				// A tile is its place in the text: the same character can be on more than one.
				<span key={index} className={styles.flap} aria-hidden="true">
					{character}
				</span>
			))}
		</span>
	);
}
