import { expect, it } from "vite-plus/test";

import { createScanner, ScanError, type Engine, type Recognise } from "./scanner.ts";

let crop = new Blob(["crop"]);
let cleaned = new Blob(["cleaned"]);

async function clean() {
	return cleaned;
}

// An engine that reads every crop with read, counting how many times it's been started.
function fakeEngine(read: Recognise = async () => "EDI") {
	let engine = {
		starts: 0,
		async start() {
			engine.starts++;
			return read;
		},
	};
	return engine;
}

// An engine whose first `failures` starts fail.
function flakyEngine(failures: number): Engine & { starts: number } {
	let engine = {
		starts: 0,
		async start(): Promise<Recognise> {
			engine.starts++;
			if (engine.starts <= failures) throw new Error("offline");
			return async () => "EDI";
		},
	};
	return engine;
}

async function failure(scan: Promise<unknown>) {
	let error = await scan.then(
		() => undefined,
		(rejection: unknown) => rejection,
	);
	if (!(error instanceof ScanError)) throw new Error(`Expected a ScanError, got ${String(error)}`);
	return error.reason;
}

it("reads the cleaned-up crop as a code", async () => {
	let read: Blob[] = [];
	let scanner = createScanner({
		clean,
		engine: fakeEngine(async (image) => {
			read.push(image);
			return "EDI\n";
		}),
	});
	expect(await scanner.scan(crop)).toEqual({ kind: "code", code: "EDI" });
	expect(read).toEqual([cleaned]);
});

it("says why the letters read aren't a code", async () => {
	let scanner = createScanner({ clean, engine: fakeEngine(async () => "EDINBURGH") });
	expect(await scanner.scan(crop)).toEqual({ kind: "too-long", word: "EDINBURGH" });
});

it("reads the crop once when finding its line gives a code", async () => {
	let layouts: string[] = [];
	let scanner = createScanner({
		clean,
		engine: fakeEngine(async (_, layout) => {
			layouts.push(layout);
			return "EDI";
		}),
	});
	await scanner.scan(crop);
	expect(layouts).toEqual(["line"]);
});

it("reads the crop as a raw line when finding its line doesn't give a code", async () => {
	let read: [Blob, string][] = [];
	let scanner = createScanner({
		clean,
		engine: fakeEngine(async (image, layout) => {
			read.push([image, layout]);
			return layout === "line" ? "" : "IRN";
		}),
	});
	expect(await scanner.scan(crop)).toEqual({ kind: "code", code: "IRN" });
	expect(read).toEqual([
		[cleaned, "line"],
		[cleaned, "raw-line"],
	]);
});

it("says why the first read wasn't a code when neither read gives one", async () => {
	let scanner = createScanner({
		clean,
		engine: fakeEngine(async (_, layout) => (layout === "line" ? "EDINBURGH" : "")),
	});
	expect(await scanner.scan(crop)).toEqual({ kind: "too-long", word: "EDINBURGH" });
});

it("shows the cleaned-up crop before reading it", async () => {
	let events: string[] = [];
	let scanner = createScanner({
		clean,
		engine: fakeEngine(async () => {
			events.push("read");
			return "EDI";
		}),
	});
	await scanner.scan(crop, (image) => events.push(image === cleaned ? "cleaned" : "other"));
	expect(events).toEqual(["cleaned", "read"]);
});

it("loads the reader once, however many crops it reads", async () => {
	let engine = fakeEngine();
	let scanner = createScanner({ clean, engine });
	scanner.warmUp();
	await scanner.scan(crop);
	await scanner.scan(crop);
	expect(engine.starts).toBe(1);
});

it("says when the reader can't be loaded, and loads it again on the next scan", async () => {
	let engine = flakyEngine(1);
	let scanner = createScanner({ clean, engine });
	expect(await failure(scanner.scan(crop))).toBe("reader-unavailable");
	expect(await scanner.scan(crop)).toEqual({ kind: "code", code: "EDI" });
	expect(engine.starts).toBe(2);
});

it("tries again on the next scan when warming up fails", async () => {
	let engine = flakyEngine(1);
	let scanner = createScanner({ clean, engine });
	scanner.warmUp();
	// Lets the failed warm-up settle before the scan.
	await new Promise((resolve) => setTimeout(resolve));
	expect(await scanner.scan(crop)).toEqual({ kind: "code", code: "EDI" });
	expect(engine.starts).toBe(2);
});

it("says the crop is unreadable when it can't be cleaned up", async () => {
	let engine = fakeEngine();
	let scanner = createScanner({
		clean: async () => {
			throw new Error("not an image");
		},
		engine,
	});
	expect(await failure(scanner.scan(crop))).toBe("unreadable");
});

it("says the crop is unreadable when reading it fails, and keeps the reader", async () => {
	let reads = 0;
	let engine = fakeEngine(async () => {
		reads++;
		if (reads === 1) throw new Error("recognise failed");
		return "EDI";
	});
	let scanner = createScanner({ clean, engine });
	expect(await failure(scanner.scan(crop))).toBe("unreadable");
	expect(await scanner.scan(crop)).toEqual({ kind: "code", code: "EDI" });
	expect(engine.starts).toBe(1);
});
