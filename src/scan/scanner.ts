import { guessCode, type Guess } from "./guess-code.ts";

// How the reader finds the text in a crop: "line" looks for a line of text in it first, "raw-line"
// reads the whole crop as one line. Each reads some crops the other can't: finding the line
// misses some heavy letters, such as bold italics on a can, that reading it raw gets right.
export type Layout = "line" | "raw-line";

// Reads the text in a cleaned crop.
export type Recognise = (cleaned: Blob, layout: Layout) => Promise<string>;

// The reader that does the reading: Tesseract.js in the app (see ocr.ts). start loads it, which
// can fail, e.g. offline before the first scan.
export type Engine = { start(): Promise<Recognise> };

// Why a scan failed: the reader couldn't be loaded, or this crop couldn't be read at all.
export type ScanFailure = "reader-unavailable" | "unreadable";

export class ScanError extends Error {
	readonly reason: ScanFailure;

	constructor(reason: ScanFailure, options?: ErrorOptions) {
		super(
			reason === "reader-unavailable"
				? "The reader couldn't be loaded"
				: "The crop couldn't be read",
			options,
		);
		this.name = "ScanError";
		this.reason = reason;
	}
}

export type Scanner = ReturnType<typeof createScanner>;

// Turns a crop into a guess at its code: cleans it up, then reads it (see README "How a turn works").
// The reader is loaded once and kept; only a failed load is tried again, on the next scan.
export function createScanner({
	clean,
	engine,
}: {
	// Cleans a crop up for reading (prepareCrop in the app).
	clean: (crop: Blob) => Promise<Blob>;
	engine: Engine;
}) {
	let reader: Promise<Recognise> | undefined;

	function load(): Promise<Recognise> {
		reader ??= engine.start().catch((error: unknown) => {
			// Let the next scan try again, e.g. once the phone is back online.
			reader = undefined;
			throw new ScanError("reader-unavailable", { cause: error });
		});
		return reader;
	}

	return {
		// Starts loading the reader, so it's ready, or nearly, by the time the player has cropped. A
		// failure shows on the next scan.
		warmUp(): void {
			load().catch(() => {});
		},

		// Reads a crop as a guess at its code: finding the line first, then, if that doesn't give a
		// code, reading it as a raw line. If neither does, the guess says why the first read didn't.
		// onCleaned gets the crop as the reader sees it, before it's read. Rejects only with a
		// ScanError.
		async scan(crop: Blob, onCleaned?: (cleaned: Blob) => void): Promise<Guess> {
			let cleaned = await clean(crop).catch((error: unknown) => {
				throw new ScanError("unreadable", { cause: error });
			});
			onCleaned?.(cleaned);
			let recognise = await load();
			let read = async (layout: Layout) =>
				guessCode(
					await recognise(cleaned, layout).catch((error: unknown) => {
						throw new ScanError("unreadable", { cause: error });
					}),
				);
			let guess = await read("line");
			if (guess.kind === "code") return guess;
			let raw = await read("raw-line");
			return raw.kind === "code" ? raw : guess;
		},
	};
}
