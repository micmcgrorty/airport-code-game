import { use, useState } from "react";

import { loadAirports, type Airports } from "../airports/airports.ts";
import { BackIcon, SearchIcon } from "../app/icons.tsx";
import buttons from "../app/buttons.module.css";
import { groupByAirport, type AirportSightings, type Sighting } from "../sightings/sightings.ts";
import { byTier, findAirports, sortAirports, type Sort } from "./browse.ts";
import styles from "./collection-screen.module.css";

const SORTS: { sort: Sort; name: string }[] = [
	{ sort: "rarest", name: "Rarest" },
	{ sort: "recent", name: "Recent" },
	{ sort: "most-seen", name: "Most seen" },
	{ sort: "a-z", name: "A–Z" },
];

// How many more airports each "Show more" shows. A long collection is shown a page at a time, so
// it doesn't draw hundreds of thumbnails at once.
const PAGE = 20;

// Every airport the player has spotted, to search and sort.
export function CollectionScreen({
	list,
	onBack,
}: {
	list: Promise<Sighting[]>;
	onBack: () => void;
}) {
	let seen = use(list);
	let airports = use(loadAirports());
	let [query, setQuery] = useState("");
	let [sort, setSort] = useState<Sort>("rarest");
	let [shown, setShown] = useState(PAGE);

	let all = groupByAirport(seen);
	let found = sortAirports(
		findAirports(all, (code) => airports.find(code), query),
		sort,
	);
	let page = found.slice(0, shown);

	return (
		<section className={styles.screen} aria-labelledby="collection-heading">
			<div className={styles.heading}>
				<button type="button" className={styles.back} aria-label="Back" onClick={onBack}>
					<BackIcon />
				</button>
				<h2 id="collection-heading">Your collection</h2>
			</div>
			<p className={styles.counts}>
				{all.length} {all.length === 1 ? "airport" : "airports"} · {seen.length}{" "}
				{seen.length === 1 ? "sighting" : "sightings"}
			</p>

			<label className={styles.search}>
				<SearchIcon />
				<span className="visually-hidden">Find an airport</span>
				<input
					type="search"
					placeholder="Code, airport or place"
					value={query}
					onChange={(event) => {
						setQuery(event.currentTarget.value);
						setShown(PAGE);
					}}
				/>
			</label>

			<fieldset className={styles.sorts}>
				<legend className="visually-hidden">Sort by</legend>
				{SORTS.map((option) => (
					<button
						key={option.sort}
						type="button"
						className={styles.sort}
						aria-pressed={sort === option.sort}
						onClick={() => {
							setSort(option.sort);
							setShown(PAGE);
						}}
					>
						{option.name}
					</button>
				))}
			</fieldset>

			{found.length === 0 ? (
				<p className={styles.none}>No airports match “{query.trim()}”.</p>
			) : sort === "rarest" ? (
				byTier(page).map((section) => (
					<section key={section.tier} aria-label={section.tier}>
						<h3 className={styles.tier}>
							<span>
								{section.tier} · {section.points} each
							</span>
							<span>{section.airports.length}</span>
						</h3>
						<AirportList groups={section.airports} airports={airports} Heading="h4" />
					</section>
				))
			) : (
				<AirportList groups={page} airports={airports} Heading="h3" />
			)}

			{found.length > 0 && (
				<div className={styles.more}>
					{shown < found.length && (
						<button
							type="button"
							className={buttons.secondary}
							onClick={() => setShown((count) => count + PAGE)}
						>
							Show {Math.min(PAGE, found.length - shown)} more
						</button>
					)}
					<p>
						Showing {page.length} of {found.length} airports
					</p>
				</div>
			)}
		</section>
	);
}

// Heading is the level of each airport's code: under the tier headings, or straight under the screen's.
function AirportList({
	groups,
	airports,
	Heading,
}: {
	groups: AirportSightings[];
	airports: Airports;
	Heading: "h3" | "h4";
}) {
	return (
		<ul className={styles.list}>
			{groups.map((group) => {
				let airport = airports.find(group.code);
				return (
					<li key={group.code} className={styles.entry}>
						<img className={styles.thumbnail} src={group.latest.thumbnail} alt="" />
						<div className={styles.details}>
							<Heading className={styles.code}>
								{group.code} <span>×{group.count}</span>
							</Heading>
							{airport && (
								<a
									href={`https://ourairports.com/airports/${airport.ident}/`}
									target="_blank"
									rel="noreferrer"
								>
									{airport.name}
								</a>
							)}
							<p>{[airport?.city, airport?.country].filter(Boolean).join(", ")}</p>
						</div>
						<p className={styles.points}>{group.points}</p>
					</li>
				);
			})}
		</ul>
	);
}
