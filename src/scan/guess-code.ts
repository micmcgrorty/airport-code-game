// What the OCR text says about the photo: an airport code to look up, or why it isn't one.
export type Guess =
	| { kind: "code"; code: string }
	| { kind: "too-long"; word: string }
	| { kind: "too-short"; word: string }
	| { kind: "several-words"; words: string[] }
	| { kind: "no-letters" };

// Accepts exactly one three-letter word. Never guesses which letters of a longer word were meant.
// Spaced-out single letters ("G L A") count as one word.
export function guessCode(text: string): Guess {
	let words = text.toUpperCase().split(/\s+/).filter(Boolean);
	let spacedOut = words.every((word) => word.length === 1);
	if (words.length > 1 && !spacedOut) return { kind: "several-words", words };

	let word = words.join("");
	if (word.length === 0) return { kind: "no-letters" };
	if (word.length < 3) return { kind: "too-short", word };
	if (word.length > 3) return { kind: "too-long", word };
	return { kind: "code", code: word };
}
