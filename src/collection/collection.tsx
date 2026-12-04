import { use } from "react";

import { loadAirports } from "../airports/airports.ts";
import { groupByAirport, totalScore, type Sighting } from "../sightings/sightings.ts";
import styles from "./collection.module.css";

// The player's score and every airport they've spotted, the most recently seen first.
export function Collection({ list }: { list: Promise<Sighting[]> }) {
	let seen = use(list);
	return (
		<section className={styles.collection} aria-labelledby="collection-heading">
			<div className={styles.summary}>
				<h2 id="collection-heading">Your collection</h2>
				<p className={styles.total}>{totalScore(seen)} points</p>
			</div>
			{seen.length === 0 ? (
				<p className={styles.empty}>
					No sightings yet. Spot three letters in the wild that make an airport code, and snap them.
				</p>
			) : (
				<Airports seen={seen} />
			)}
		</section>
	);
}

function Airports({ seen }: { seen: Sighting[] }) {
	let airports = use(loadAirports());
	return (
		<ul className={styles.list}>
			{groupByAirport(seen).map((group) => {
				let airport = airports.find(group.code);
				return (
					<li key={group.code} className={styles.entry}>
						<img className={styles.thumbnail} src={group.latest.thumbnail} alt="" />
						<div className={styles.details}>
							<h3 className={styles.code}>{group.code}</h3>
							{airport && (
								<a
									href={`https://ourairports.com/airports/${airport.ident}/`}
									target="_blank"
									rel="noreferrer"
								>
									{airport.name}
								</a>
							)}
							<p>
								×{group.count} · {group.points} points
							</p>
						</div>
					</li>
				);
			})}
		</ul>
	);
}
