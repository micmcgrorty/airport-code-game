import type { ImageFile } from "../app/turn.ts";
import styles from "./reading-screen.module.css";

export function ReadingScreen({ crop, cleaned }: { crop: ImageFile; cleaned?: ImageFile }) {
	return (
		<section className={styles.screen}>
			<img className={styles.crop} src={crop.url} alt="Your crop" />
			{cleaned && (
				<img className={styles.crop} src={cleaned.url} alt="Your crop, cleaned up for reading" />
			)}
			<p>Reading the letters…</p>
		</section>
	);
}
