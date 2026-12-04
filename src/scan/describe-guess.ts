import type { Guess } from "./guess-code.ts";

// Why a crop doesn't give a code: the letters read aren't one three-letter word, or the crop
// couldn't be read at all.
export type Unreadable = Exclude<Guess, { kind: "code" }> | { kind: "unreadable-crop" };

// Why the crop doesn't give a code, for the player.
export function describeGuess(reason: Unreadable): string {
	switch (reason.kind) {
		case "too-long":
			return `That reads as ${reason.word}, which is ${reason.word.length} letters. A code is exactly three letters on their own, with nothing either side.`;
		case "too-short":
			return `That reads as ${reason.word}, which is only ${reason.word.length} letters. Crop around all three.`;
		case "several-words":
			return `That reads as more than one word: ${reason.words.join(" ")}. Crop to just the three letters.`;
		case "no-letters":
			return "No letters could be read. Try a tighter crop, or retake the photo in better light.";
		case "unreadable-crop":
			return "That crop couldn't be read. Try cropping again, or retake the photo.";
		default:
			return reason satisfies never;
	}
}
