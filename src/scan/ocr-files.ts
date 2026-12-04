import { createReadStream, readFileSync } from "node:fs";
import { createRequire } from "node:module";

import type { Plugin } from "vite-plus";

import { OCR_PATH } from "./ocr-path.ts";

let require = createRequire(import.meta.url);

// Tesseract.js picks one core build at runtime by what the browser supports. With the LSTM engine
// only (the app never uses the legacy one) these are the three it can pick.
const FILES: Record<string, string> = {
	"worker.min.js": require.resolve("tesseract.js/dist/worker.min.js"),
	"tesseract-core-lstm.wasm.js": require.resolve("tesseract.js-core/tesseract-core-lstm.wasm.js"),
	"tesseract-core-simd-lstm.wasm.js":
		require.resolve("tesseract.js-core/tesseract-core-simd-lstm.wasm.js"),
	"tesseract-core-relaxedsimd-lstm.wasm.js":
		require.resolve("tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js"),
	// The integer-quantised "best" English model: 2.9 MB, against 11 MB for the full one.
	"eng.traineddata.gz": require.resolve("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz"),
};

// Serves Tesseract's files at OCR_PATH from node_modules in dev, and copies them into the build.
export function ocrFiles(): Plugin {
	return {
		name: "ocr-files",
		configureServer(server) {
			server.middlewares.use((request, response, next) => {
				let path = request.url?.startsWith(OCR_PATH) && FILES[request.url.slice(OCR_PATH.length)];
				if (!path) return next();
				response.setHeader(
					"Content-Type",
					path.endsWith(".js") ? "text/javascript" : "application/octet-stream",
				);
				createReadStream(path).pipe(response);
			});
		},
		generateBundle() {
			for (let [name, path] of Object.entries(FILES)) {
				this.emitFile({
					type: "asset",
					fileName: OCR_PATH.slice(1) + name,
					source: readFileSync(path),
				});
			}
		},
	};
}
