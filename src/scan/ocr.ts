import { createWorker, OEM, PSM } from "tesseract.js";

import { OCR_PATH } from "./ocr-path.ts";
import type { Engine } from "./scanner.ts";

// The app's reader: Tesseract.js, in its own web worker so the page stays responsive while it
// reads. Starting it loads about 7 MB the first time.
export const tesseract: Engine = {
	async start() {
		// If the English model fails to load, createWorker never settles: Tesseract.js only reports
		// the error to errorHandler. So that error rejects this instead.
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
		// The crop is capital letters.
		await worker.setParameters({ tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ" });
		return async (cleaned, layout) => {
			// The worker runs its jobs in the order they're sent, so sending both at once keeps the
			// layout with its crop even if another scan is reading too.
			let [, result] = await Promise.all([
				worker.setParameters({
					tessedit_pageseg_mode: layout === "line" ? PSM.SINGLE_LINE : PSM.RAW_LINE,
				}),
				worker.recognize(cleaned),
			]);
			return result.data.text;
		};
	},
};
