import { use, type ReactNode } from "react";

import { countryName, loadAirports } from "../airports/airports.ts";
import { Flaps } from "../app/flaps.tsx";
import { ArrowIcon, ExternalIcon } from "../app/icons.tsx";
import {
	sightingCount,
	totalScore,
	type AirportSightings,
	type Sighting,
} from "../sightings/sightings.ts";
import buttons from "../app/buttons.module.css";
import styles from "./scored-screen.module.css";

let dateFormat = new Intl.DateTimeFormat("en-GB", {
	day: "numeric",
	month: "short",
	year: "numeric",
});
let numberFormat = new Intl.NumberFormat("en-GB");

// The points a sighting just scored, as a boarding pass, and the total they bring the score to.
// list is the player's collection, this sighting included.
export function ScoredScreen({
	sighting,
	list,
	snap,
	onDone,
}: {
	sighting: Sighting;
	list: Promise<AirportSightings[]>;
	snap: ReactNode;
	onDone: () => void;
}) {
	let airport = use(loadAirports()).find(sighting.code);
	let groups = use(list);
	let times = groups.find((group) => group.code === sighting.code)?.count ?? 1;
	let total = totalScore(groups);
	let place = airport && [airport.city, countryName(airport.country)].filter(Boolean).join(", ");

	return (
		<section className={styles.screen}>
			<div className={styles.headline}>
				<p className="label">Sighting recorded</p>
				<h2>
					<Flaps
						text={`+${sighting.points}`}
						label={`+${sighting.points} points`}
						size="large"
						accent
					/>
				</h2>
				<p className={styles.news}>
					{times === 1 ? "A new airport for your board" : `${sighting.code} spotted again`}
				</p>
			</div>

			<article className={styles.pass}>
				<p className={styles.band}>
					<span>Sighting nº {sightingCount(groups)}</span>
					<span>{dateFormat.format(sighting.seenAt)}</span>
				</p>
				<div className={styles.body}>
					<div className={styles.where}>
						<p className={styles.code}>{sighting.code}</p>
						<h3>{airport?.name}</h3>
						<p>{place}</p>
					</div>
					<img className={styles.thumbnail} src={sighting.thumbnail} alt="" />
				</div>
				<dl className={styles.facts}>
					<div>
						<dt className="label">Tier</dt>
						<dd>{sighting.tier}</dd>
					</div>
					<div>
						<dt className="label">Times spotted</dt>
						<dd>{times === 1 ? "First time" : `${times} times`}</dd>
					</div>
				</dl>
				{airport && (
					<a
						className={styles.more}
						href={`https://ourairports.com/airports/${airport.ident}/`}
						target="_blank"
						rel="noreferrer"
					>
						More about {sighting.code} on OurAirports
						<ExternalIcon size={16} />
					</a>
				)}
			</article>

			<p className={styles.total}>
				<span className="label">Total score</span>
				<span className={styles.change}>
					<span className={styles.before}>
						<span className="visually-hidden">from </span>
						{numberFormat.format(total - sighting.points)}
					</span>
					<ArrowIcon size={16} />
					<span className={styles.after}>
						<span className="visually-hidden">to </span>
						{numberFormat.format(total)}
					</span>
				</span>
			</p>

			<div className={styles.actions}>
				{snap}
				<button type="button" className={buttons.secondary} onClick={onDone}>
					Back to your board
				</button>
			</div>
		</section>
	);
}
