import { tesseract } from "./ocr.ts";
import { prepareCrop } from "./prepare-crop.ts";
import { createScanner } from "./scanner.ts";

// The app's one scanner: crops cleaned up on a canvas and read by Tesseract.js.
export const scanner = createScanner({ clean: prepareCrop, engine: tesseract });
