import { version as engVersion } from "@tesseract.js-data/eng/package.json";
import { version as tesseractVersion } from "tesseract.js/package.json";

// Where the app loads Tesseract's files from: our own origin, not a CDN, so the reader works
// offline once the service worker has cached them. ocr-files.ts serves them there. The path names
// the packages' versions, so an upgrade gets new URLs: the files can be cached for good, and a
// cached old worker is never mixed with a new core.
export const OCR_PATH = `/ocr/tesseract-${tesseractVersion}-eng-${engVersion}/`;
