import type { Photo } from "../app/turn.ts";
import styles from "./crop-screen.module.css";

export function CropScreen({ photo, onRetake }: { photo: Photo; onRetake: () => void }) {
	return (
		<section className={styles.screen}>
			<img className={styles.photo} src={photo.url} alt="What you snapped" />
			<button type="button" className={styles.secondary} onClick={onRetake}>
				Retake
			</button>
		</section>
	);
}
