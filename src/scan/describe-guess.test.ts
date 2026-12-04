import { expect, it } from "vite-plus/test";

import { describeGuess } from "./describe-guess.ts";

it("says a longer word doesn't count, naming it and its length", () => {
	expect(describeGuess({ kind: "too-long", word: "EDINBURGH" })).toBe(
		"That reads as EDINBURGH, which is 9 letters. A code is exactly three letters on their own, with nothing either side.",
	);
});

it("says when fewer than three letters were read", () => {
	expect(describeGuess({ kind: "too-short", word: "ED" })).toBe(
		"That reads as ED, which is only 2 letters. Crop around all three.",
	);
});

it("says when more than one word was read", () => {
	expect(describeGuess({ kind: "several-words", words: ["EDI", "GLA"] })).toBe(
		"That reads as more than one word: EDI GLA. Crop to just the three letters.",
	);
});

it("says when the crop couldn't be read at all", () => {
	expect(describeGuess({ kind: "unreadable-crop" })).toBe(
		"That crop couldn't be read. Try cropping again, or retake the photo.",
	);
});

it("says when no letters were read", () => {
	expect(describeGuess({ kind: "no-letters" })).toBe(
		"No letters could be read. Try a tighter crop, or retake the photo in better light.",
	);
});
