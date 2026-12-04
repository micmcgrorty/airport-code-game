import { expect, it } from "vite-plus/test";

import { guessCode } from "./guess-code.ts";

it("reads a three-letter word as a code", () => {
	expect(guessCode("EDI")).toEqual({ kind: "code", code: "EDI" });
});

it("ignores case and surrounding whitespace", () => {
	expect(guessCode("  edi\n")).toEqual({ kind: "code", code: "EDI" });
});

it("rejects a longer word rather than guessing which three letters were meant", () => {
	expect(guessCode("EDINBURGH")).toEqual({ kind: "too-long", word: "EDINBURGH" });
});

it("rejects a word with fewer than three letters", () => {
	expect(guessCode("ED")).toEqual({ kind: "too-short", word: "ED" });
});

it("says when it read no letters at all", () => {
	expect(guessCode(" \n ")).toEqual({ kind: "no-letters" });
});

it("reads spaced-out letters as one word", () => {
	expect(guessCode("G L A")).toEqual({ kind: "code", code: "GLA" });
});

it("rejects more than one word", () => {
	expect(guessCode("EDI GLA")).toEqual({ kind: "several-words", words: ["EDI", "GLA"] });
});

it("rejects spaced-out letters that spell a longer word", () => {
	expect(guessCode("G L A S")).toEqual({ kind: "too-long", word: "GLAS" });
});
