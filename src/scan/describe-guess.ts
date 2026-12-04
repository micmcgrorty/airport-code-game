import type { Guess } from "./guess-code.ts";

// Why the letters read don't make a code, for the player.
export function describeGuess(guess: Exclude<Guess, { kind: "code" }>): string {
	switch (guess.kind) {
		case "too-long":
			return `That reads as ${guess.word}, which is ${guess.word.length} letters. A code is exactly three letters on their own, with nothing either side.`;
		case "too-short":
			return `That reads as ${guess.word}, which is only ${guess.word.length} letters. Crop around all three.`;
		case "several-words":
			return `That reads as more than one word: ${guess.words.join(" ")}. Crop to just the three letters.`;
		case "no-letters":
			return "No letters could be read. Try a tighter crop, or retake the photo in better light.";
		default:
			return guess satisfies never;
	}
}
