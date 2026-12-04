import type { Unreadable } from "../scan/describe-guess.ts";
import type { Guess } from "../scan/guess-code.ts";
import type { ScanFailure } from "../scan/scanner.ts";
import type { Sighting } from "../sightings/sightings.ts";

// An image the app holds in memory, with an object URL to show it by.
export type ImageFile = { blob: Blob; url: string };

// Where a turn is (see README "How a turn works"): snap a photo, crop it to the three letters,
// read them, then confirm them (fixing any misread letter) and score the sighting.
export type Turn =
	| { stage: "snapping" }
	| { stage: "cropping"; photo: ImageFile }
	// cleaned is the crop as the reader sees it, once it's been cleaned up. failed means the reader
	// couldn't be loaded (e.g. offline on the first scan).
	| { stage: "reading"; photo: ImageFile; crop: ImageFile; cleaned?: ImageFile; failed?: true }
	| { stage: "confirming"; photo: ImageFile; crop: ImageFile; letters: string[] }
	// The crop doesn't give a code; reason says why.
	| { stage: "unreadable"; photo: ImageFile; crop: ImageFile; reason: Unreadable }
	| { stage: "scored"; sighting: Sighting };

export type TurnAction =
	| { type: "photo-taken"; photo: ImageFile }
	| { type: "start-over" }
	| { type: "cropped"; crop: ImageFile }
	| { type: "cleaned"; cleaned: ImageFile }
	// guess is what the scan made of the crop.
	| { type: "scanned"; guess: Guess }
	// position is 0, 1 or 2; letter is A–Z, or "" when the player clears the tile.
	| { type: "letter-changed"; position: number; letter: string }
	| { type: "recorded"; sighting: Sighting }
	| { type: "crop-again" }
	| { type: "scan-failed"; reason: ScanFailure }
	| { type: "reading-again" };

export function startTurn(): Turn {
	return { stage: "snapping" };
}

export function turnReducer(turn: Turn, action: TurnAction): Turn {
	switch (action.type) {
		case "photo-taken":
			return { stage: "cropping", photo: action.photo };
		case "start-over":
			return startTurn();
		case "cropped":
			return turn.stage === "cropping"
				? { stage: "reading", photo: turn.photo, crop: action.crop }
				: turn;
		case "cleaned":
			return turn.stage === "reading" ? { ...turn, cleaned: action.cleaned } : turn;
		case "scanned": {
			if (turn.stage !== "reading") return turn;
			let { photo, crop } = turn;
			let { guess } = action;
			return guess.kind === "code"
				? { stage: "confirming", photo, crop, letters: guess.code.split("") }
				: { stage: "unreadable", photo, crop, reason: guess };
		}
		case "letter-changed":
			return turn.stage === "confirming"
				? { ...turn, letters: turn.letters.with(action.position, action.letter) }
				: turn;
		case "recorded":
			return { stage: "scored", sighting: action.sighting };
		case "crop-again":
			return "photo" in turn ? { stage: "cropping", photo: turn.photo } : turn;
		case "scan-failed": {
			if (turn.stage !== "reading") return turn;
			let { photo, crop } = turn;
			return action.reason === "reader-unavailable"
				? { ...turn, failed: true }
				: { stage: "unreadable", photo, crop, reason: { kind: "unreadable-crop" } };
		}
		case "reading-again":
			return turn.stage === "reading"
				? { stage: "reading", photo: turn.photo, crop: turn.crop }
				: turn;
		default:
			return action satisfies never;
	}
}
