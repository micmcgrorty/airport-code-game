import { use, useRef } from "react";

import { countryName, loadAirports, type Airport } from "../airports/airports.ts";
import type { ImageFile } from "../app/turn.ts";
import { scoreAirport } from "../scoring/score-airport.ts";
import buttons from "../app/buttons.module.css";
import styles from "./confirm-screen.module.css";

// The three tiles, in order. Letters can repeat ("AAA"), so a tile is known by its position.
const POSITIONS = ["First", "Second", "Third"] as const;

// Shows the letters read on three tiles the player can correct, and the airport they spell.
export function ConfirmScreen({
	crop,
	letters,
	onLetterChange,
	onRecord,
	onStartOver,
}: {
	crop: ImageFile;
	letters: string[];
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
			<img className={styles.crop} src={crop.url} alt="Your crop" />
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
			<p className={styles.hint}>Tap a letter to fix it if it was misread.</p>
			{airport ? (
				<AirportCard airport={airport} />
			) : (
				<p className={styles.notFound}>
					{code.length === 3 ? `${code} isn't an airport code.` : "Fill in all three letters."}
				</p>
			)}
			<button
				type="button"
				className={buttons.primary}
				disabled={!airport}
				onClick={() => airport && onRecord(airport)}
			>
				Record sighting
			</button>
			<button type="button" className={buttons.secondary} onClick={onStartOver}>
				Start over
			</button>
		</section>
	);
}

function AirportCard({ airport }: { airport: Airport }) {
	let { tier, points } = scoreAirport(airport);
	let place = [airport.city, countryName(airport.country)].filter(Boolean).join(", ");
	return (
		<div className={styles.card}>
			<h2>{airport.name}</h2>
			<p>{place}</p>
			<p className={styles.score}>
				{tier} · {points} points
			</p>
		</div>
	);
}
