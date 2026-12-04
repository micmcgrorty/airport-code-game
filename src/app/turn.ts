import type { Airport } from "../airports/airports.ts";
import type { Unreadable } from "../scan/describe-guess.ts";
import { ScanError, type Scanner } from "../scan/scanner.ts";
import type { Sighting } from "../sightings/sightings.ts";

// An image the turn holds in memory, with an object URL to show it by.
export type ImageFile = { blob: Blob; url: string };

// Where a turn is (see README "How a turn works"): snap a photo, crop it to the three letters,
// read them, then confirm them (fixing any misread letter) and score the sighting.
export type Turn =
	| { stage: "snapping" }
	| { stage: "cropping"; photo: ImageFile }
	// cleaned is the crop as the reader sees it, once it's been cleaned up. failed means the reader
	// couldn't be loaded (e.g. offline on the first scan).
	| { stage: "reading"; photo: ImageFile; crop: ImageFile; cleaned?: ImageFile; failed?: true }
	// recording is set while the sighting is being saved, and recordFailed when saving it failed.
	| {
			stage: "confirming";
			photo: ImageFile;
			crop: ImageFile;
			letters: string[];
			recording?: true;
			recordFailed?: true;
	  }
	// The crop doesn't give a code; reason says why.
	| { stage: "unreadable"; photo: ImageFile; crop: ImageFile; reason: Unreadable }
	| { stage: "scored"; sighting: Sighting };

// What a turn needs from outside it.
export type TurnPorts = {
	scanner: Pick<Scanner, "warmUp" | "scan">;
	// Object URLs in the app: show makes one for an image, release frees its memory.
	images: { show(image: Blob): string; release(url: string): void };
	// Records a sighting of the airport, from the crop of its code.
	record(airport: Airport, crop: Blob): Promise<Sighting>;
};

export type TurnStore = ReturnType<typeof createTurn>;

// A turn, from snapping a photo to scoring the sighting. It owns the turn's images, releasing each
// once the turn no longer shows it, and its async work: a result that arrives after the player has
// moved on is dropped. A call the turn can't act on, in its stage or while it's busy, does nothing.
export function createTurn(ports: TurnPorts) {
	let turn: Turn = { stage: "snapping" };
	let listeners = new Set<() => void>();
	// Count scans and recordings, so one that has been overtaken knows to drop its result.
	let scans = 0;
	let recordings = 0;

	function set(next: Turn) {
		let kept = new Set(images(next).map((image) => image.url));
		for (let image of images(turn)) if (!kept.has(image.url)) ports.images.release(image.url);
		turn = next;
		for (let listener of listeners) listener();
	}

	function show(image: Blob): ImageFile {
		return { blob: image, url: ports.images.show(image) };
	}

	// Reads the crop of a turn that's reading.
	async function scan() {
		if (turn.stage !== "reading") return;
		let id = ++scans;
		let { crop } = turn;
		try {
			let guess = await ports.scanner.scan(crop.blob, (cleaned) => {
				if (id === scans && turn.stage === "reading") set({ ...turn, cleaned: show(cleaned) });
			});
			if (id !== scans || turn.stage !== "reading") return;
			let { photo } = turn;
			set(
				guess.kind === "code"
					? { stage: "confirming", photo, crop, letters: guess.code.split("") }
					: { stage: "unreadable", photo, crop, reason: guess },
			);
		} catch (error) {
			if (!(error instanceof ScanError)) throw error;
			if (id !== scans || turn.stage !== "reading") return;
			let { photo } = turn;
			set(
				error.reason === "reader-unavailable"
					? { stage: "reading", photo, crop, failed: true }
					: { stage: "unreadable", photo, crop, reason: { kind: "unreadable-crop" } },
			);
		}
	}

	return {
		get: (): Turn => {
			return turn;
		},

		subscribe: (listener: () => void): (() => void) => {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},

		// Starts a turn with a photo: from the home screen, or straight after scoring.
		takePhoto: (photo: Blob) => {
			if (turn.stage !== "snapping" && turn.stage !== "scored") return;
			set({ stage: "cropping", photo: show(photo) });
			// Loads the reader while the player crops.
			ports.scanner.warmUp();
		},

		// Reads the letters in the player's crop of the photo.
		crop: (crop: Blob) => {
			if (turn.stage !== "cropping") return;
			set({ stage: "reading", photo: turn.photo, crop: show(crop) });
			void scan();
		},

		// Reads the crop again, after the reader couldn't be loaded.
		tryAgain: () => {
			if (turn.stage !== "reading" || !turn.failed) return;
			set({ stage: "reading", photo: turn.photo, crop: turn.crop });
			void scan();
		},

		// Goes back to cropping the same photo.
		cropAgain: () => {
			if (!("photo" in turn) || (turn.stage === "confirming" && turn.recording)) return;
			set({ stage: "cropping", photo: turn.photo });
		},

		// Fixes a misread letter: position is 0, 1 or 2; letter is A–Z, or "" to clear the tile.
		changeLetter: (position: number, letter: string) => {
			if (turn.stage !== "confirming" || turn.recording) return;
			set({ ...turn, letters: turn.letters.with(position, letter) });
		},

		// Records the sighting of the airport the letters spell, then shows its score.
		record: async (airport: Airport) => {
			if (turn.stage !== "confirming" || turn.recording) return;
			let id = ++recordings;
			let { photo, crop, letters } = turn;
			set({ stage: "confirming", photo, crop, letters, recording: true });
			try {
				let sighting = await ports.record(airport, crop.blob);
				if (id !== recordings || turn.stage !== "confirming") return;
				set({ stage: "scored", sighting });
			} catch {
				if (id !== recordings || turn.stage !== "confirming") return;
				set({ stage: "confirming", photo, crop, letters, recordFailed: true });
			}
		},

		// Goes back to the home screen, letting go of the turn's images. Anything still in flight is
		// overtaken.
		startOver: () => {
			scans++;
			recordings++;
			set({ stage: "snapping" });
		},
	};
}

// The images a turn is showing.
function images(turn: Turn): ImageFile[] {
	switch (turn.stage) {
		case "snapping":
		case "scored":
			return [];
		case "cropping":
			return [turn.photo];
		case "reading":
			return turn.cleaned ? [turn.photo, turn.crop, turn.cleaned] : [turn.photo, turn.crop];
		case "confirming":
		case "unreadable":
			return [turn.photo, turn.crop];
		default:
			return turn satisfies never;
	}
}
