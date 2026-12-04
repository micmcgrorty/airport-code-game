import { use } from "react";

import { loadAirports } from "../airports/airports.ts";
import { Flaps } from "../app/flaps.tsx";
import {
	rankByPoints,
	rarest,
	sightingCount,
	totalScore,
	type AirportSightings,
} from "../sightings/sightings.ts";
import styles from "./collection.module.css";

// How many airports the home screen's board shows.
const BOARD_SIZE = 5;

// The home screen shows the player's score, then the snap button, then their board. The snap
// button goes between them, outside what waits for the collection to load, so it's never swapped
// for a new one while a photo is being picked.

// The total score, and counts of what's been spotted.
export function Score({ list }: { list: Promise<AirportSightings[]> }) {
	let groups = use(list);
	let total = totalScore(groups);
	let best = rarest(groups);
	return (
		<section className={styles.score} aria-labelledby="score-heading">
			<h2 id="score-heading" className="label">
				Total score
			</h2>
			<p className={styles.total}>
				<Flaps text={String(total)} label={`${total} points`} size="large" />
				<span className={styles.unit} aria-hidden="true">
					pts
				</span>
			</p>
			{best && (
				<dl className={styles.stats}>
					<div>
						<dt>airports</dt>
						<dd>{groups.length}</dd>
					</div>
					<div>
						<dt>sightings</dt>
						<dd>{sightingCount(groups)}</dd>
					</div>
					<div>
						<dt>rarest find</dt>
						<dd className={styles.code}>{best.code}</dd>
					</div>
				</dl>
			)}
		</section>
	);
}

// The airports that have scored most, with a way to see them all.
export function Board({
	list,
	onSeeAll,
}: {
	list: Promise<AirportSightings[]>;
	onSeeAll: () => void;
}) {
	let groups = use(list);
	if (groups.length === 0) {
		return (
			<p className={styles.empty}>
				No sightings yet. Spot three letters in the wild that make an airport code, and snap them.
			</p>
		);
	}
	return <Ranking groups={groups} onSeeAll={onSeeAll} />;
}

function Ranking({ groups, onSeeAll }: { groups: AirportSightings[]; onSeeAll: () => void }) {
	let airports = use(loadAirports());
	return (
		<section className={styles.board} aria-labelledby="board-heading">
			<div className={styles.boardHeading}>
				<h2 id="board-heading">Your board</h2>
				{groups.length > BOARD_SIZE && (
					// In the heading rather than below the board, so a full board fits on a phone.
					<button type="button" className={styles.seeAll} onClick={onSeeAll}>
						See all {groups.length} airports
						<span aria-hidden="true">→</span>
					</button>
				)}
			</div>
			<ul className={styles.list}>
				{rankByPoints(groups)
					.slice(0, BOARD_SIZE)
					.map((group) => {
						let airport = airports.find(group.code);
						return (
							<li key={group.code} className={styles.entry}>
								<h3 className={styles.entryCode}>
									<Flaps text={group.code} size="small" />
								</h3>
								<div className={styles.details}>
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
										{[group.latest.tier, airport?.city, airport?.country]
											.filter(Boolean)
											.join(" · ")}
									</p>
								</div>
								<div className={styles.tally}>
									<p className={styles.points}>{group.points}</p>
									<p>×{group.count}</p>
								</div>
							</li>
						);
					})}
			</ul>
		</section>
	);
}
