import { createWorker, OEM, PSM, type Worker } from "tesseract.js";

import { OCR_PATH } from "./ocr-path.ts";

let reader: Promise<Worker> | undefined;

// Starts loading the text reader (about 7 MB the first time), if it isn't already loading. Call it
// as soon as the player picks a photo, so it's ready, or nearly, by the time they've cropped.
export function startReader(): Promise<Worker> {
	reader ??= createReader().catch((error: unknown) => {
		// Let the next scan try again, e.g. once the phone is back online.
		reader = undefined;
		throw error;
	});
	return reader;
}

async function createReader() {
	// If the English model fails to load, createWorker never settles: Tesseract.js only reports the
	// error to errorHandler. So that error rejects this instead.
	let fail: ((error: unknown) => void) | undefined;
	let failure = new Promise<never>((_, reject) => {
		fail = reject;
	});
	let worker = await Promise.race([
		createWorker("eng", OEM.LSTM_ONLY, {
			workerPath: `${OCR_PATH}worker.min.js`,
			// A folder: Tesseract.js picks the core build the browser supports.
			corePath: OCR_PATH,
			langPath: OCR_PATH,
			workerBlobURL: false,
			// The service worker caches the model, so Tesseract.js needn't keep its own copy too.
			cacheMethod: "none",
			// Without it, Tesseract.js throws errors from its message handler, uncaught. Later errors,
			// while reading, also reject recognize().
			errorHandler: (error) => fail?.(error),
		}),
		failure,
	]);
	await worker.setParameters({
		// The crop is one line of capital letters.
		tessedit_pageseg_mode: PSM.SINGLE_LINE,
		tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
	});
	return worker;
}

// Reads the letters in a cleaned-up crop. Tesseract runs in a web worker, so the page stays
// responsive while it reads.
export async function readLetters(image: Blob): Promise<string> {
	let worker = await startReader();
	let result = await worker.recognize(image);
	return result.data.text;
}
