// Where the app loads Tesseract's files from: our own origin, not a CDN, so the reader works
// offline once the service worker has cached them. ocr-files.ts serves them there.
export const OCR_PATH = "/ocr/";
