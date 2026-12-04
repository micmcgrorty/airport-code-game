import { use } from "react";

import { loadAirports } from "../airports/airports.ts";
import type { Sighting } from "../sightings/sightings.ts";
import buttons from "../app/buttons.module.css";
import styles from "./scored-screen.module.css";

export function ScoredScreen({ sighting, onNext }: { sighting: Sighting; onNext: () => void }) {
	let airport = use(loadAirports()).find(sighting.code);
	return (
		<section className={styles.screen}>
			<p className={styles.points}>+{sighting.points} points</p>
			<p className={styles.code}>{sighting.code}</p>
			<p>{airport?.name}</p>
			<p className={styles.tier}>{sighting.tier}</p>
			<button type="button" className={`${buttons.primary} ${styles.next}`} onClick={onNext}>
				Snap another
			</button>
		</section>
	);
}
