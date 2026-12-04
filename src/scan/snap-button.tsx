import { CameraIcon } from "../app/icons.tsx";
import type { ImageFile } from "../app/turn.ts";
import styles from "./snap-button.module.css";

// Opens the phone's rear camera (or a file picker on a computer). A file input works on every
// phone without asking for camera permission, and its photo comes with the camera's full resolution.
export function SnapButton({
	label = "Snap a code",
	onPhoto,
}: {
	label?: string;
	onPhoto: (photo: ImageFile) => void;
}) {
	return (
		<label className={styles.snap}>
			<input
				type="file"
				accept="image/*"
				capture="environment"
				className={styles.input}
				onChange={(event) => {
					let file = event.currentTarget.files?.[0];
					// Cleared so picking the same photo again still counts as a change.
					event.currentTarget.value = "";
					if (file) onPhoto({ blob: file, url: URL.createObjectURL(file) });
				}}
			/>
			<CameraIcon />
			{label}
		</label>
	);
}
