import type { ImageFile } from "../app/turn.ts";
import styles from "./reading-screen.module.css";

export function ReadingScreen({ crop }: { crop: ImageFile }) {
	return (
		<section className={styles.screen}>
			<img className={styles.crop} src={crop.url} alt="Your crop" />
			<p>Reading the letters…</p>
		</section>
	);
}
