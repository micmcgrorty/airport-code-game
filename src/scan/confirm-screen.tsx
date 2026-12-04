import { use, useRef } from "react";

import { countryName, loadAirports, type Airport } from "../airports/airports.ts";
import type { ImageFile } from "../app/turn.ts";
import { scoreAirport } from "../scoring/score-airport.ts";
import { TIER_COUNT, tierRank } from "../scoring/tiers.ts";
import buttons from "../app/buttons.module.css";
import styles from "./confirm-screen.module.css";
import { TurnProgress } from "./turn-progress.tsx";

// The three tiles, in order. Letters can repeat ("AAA"), so a tile is known by its position.
const POSITIONS = ["First", "Second", "Third"] as const;

// Shows the letters read on three tiles the player can correct, and the airport they spell.
export function ConfirmScreen({
	crop,
	letters,
	recording,
	recordFailed,
	onLetterChange,
	onRecord,
	onStartOver,
}: {
	crop: ImageFile;
	letters: string[];
	// Whether the sighting is being recorded, and whether recording it failed.
	recording?: boolean;
	recordFailed?: boolean;
	onLetterChange: (position: number, letter: string) => void;
	onRecord: (airport: Airport) => void;
	onStartOver: () => void;
}) {
	let airports = use(loadAirports());
	let tiles = useRef<(HTMLInputElement | null)[]>([]);
	let code = letters.join("");
	let airport = code.length === 3 ? airports.find(code) : undefined;

	return (
		<section className={styles.screen}>
			<TurnProgress step="Check" />
			<div className={styles.heading}>
				<div>
					<h2>Is this right?</h2>
					<p className={styles.hint}>Tap a letter to fix a misread.</p>
				</div>
				<img className={styles.crop} src={crop.url} alt="Your crop" />
			</div>
			<fieldset aria-label="Letters read" className={styles.tiles}>
				{POSITIONS.map((position, index) => (
					<input
						key={position}
						ref={(tile) => {
							tiles.current[index] = tile;
						}}
						className={styles.tile}
						aria-label={`${position} letter`}
						value={letters[index]}
						autoCapitalize="characters"
						autoComplete="off"
						spellCheck={false}
						onFocus={(event) => event.currentTarget.select()}
						onChange={(event) => {
							// The newest letter typed, so typing over a tile replaces it.
							let letter = event.currentTarget.value
								.toUpperCase()
								.replaceAll(/[^A-Z]/g, "")
								.slice(-1);
							onLetterChange(index, letter);
							if (letter) tiles.current[index + 1]?.focus();
						}}
					/>
				))}
			</fieldset>
			{airport ? (
				<AirportPass airport={airport} />
			) : (
				<p className={styles.notFound}>
					{code.length === 3 ? `${code} isn't an airport code.` : "Fill in all three letters."}
				</p>
			)}
			{recordFailed && (
				<p role="alert" className={styles.notFound}>
					Couldn't record the sighting. Try again.
				</p>
			)}
			<div className={styles.actions}>
				<button
					type="button"
					className={buttons.primary}
					disabled={!airport || recording}
					onClick={() => airport && onRecord(airport)}
				>
					Record sighting
				</button>
				<button type="button" className={buttons.quiet} onClick={onStartOver}>
					Start over
				</button>
			</div>
		</section>
	);
}

// The airport the letters spell, as a boarding pass: where it is above the tear, and what it
// scores on the stub.
function AirportPass({ airport }: { airport: Airport }) {
	let { tier, points } = scoreAirport(airport);
	let rank = tierRank(points);
	let place = [airport.city, countryName(airport.country)].filter(Boolean).join(", ");
	return (
		<article className={styles.pass}>
			<div className={styles.where}>
				<p className={styles.passTop}>
					<span className="label">It spells</span>
					<span className="label">{airport.ident}</span>
				</p>
				<h2>{airport.name}</h2>
				<p className={styles.place}>{place}</p>
			</div>
			<div className={styles.stub}>
				<div>
					<p className="label">
						Tier {rank} of {TIER_COUNT}
					</p>
					<p className={styles.tier}>{tier}</p>
					<Rarity rank={rank} />
				</div>
				<p className={styles.points}>
					<span className={styles.pointsValue}>{points}</span>
					<span className="label"> points</span>
				</p>
			</div>
		</article>
	);
}

// A bar per tier, lit up to this one's. It shows the "Tier 5 of 8" above it, so it's decoration.
function Rarity({ rank }: { rank: number }) {
	return (
		<div className={styles.rarity} aria-hidden="true">
			{Array.from({ length: TIER_COUNT }, (_, index) => (
				<span key={`tier-${index + 1}`} className={index < rank ? styles.lit : undefined} />
			))}
		</div>
	);
}
