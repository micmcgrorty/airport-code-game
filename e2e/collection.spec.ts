import { expect, test, type Page } from "@playwright/test";

// Snaps the EDI fixture sign, crops it, sets the letters to `code` and records the sighting.
async function record(page: Page, code: string) {
	await page.getByLabel("Snap a code").setInputFiles("e2e/fixtures/edi-sign.jpg");
	let photo = page.getByRole("img", { name: "What you snapped" });
	await expect(photo).toBeVisible();
	let shown = (await photo.boundingBox())!;
	let onScreen = (x: number, y: number) =>
		[shown.x + (x * shown.width) / 1200, shown.y + (y * shown.height) / 900] as const;
	await page.mouse.move(...onScreen(520, 410));
	await page.mouse.down();
	await page.mouse.move(...onScreen(800, 560), { steps: 5 });
	await page.mouse.up();
	await page.getByRole("button", { name: "Read the letters" }).click();
	// The first scan loads the text reader, so it gets longer than the usual 5 seconds.
	await expect(page.getByLabel("Third letter")).toHaveValue("I", { timeout: 30_000 });
	await page.getByLabel("Third letter").fill(code[2]);
	await page.getByRole("button", { name: "Record sighting" }).click();
	await page.getByRole("button", { name: "Back to your board" }).click();
}

// An airport's entry in the collection: the list item headed by its code.
function entry(page: Page, code: string) {
	return page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: code }) });
}

test("a new player has no sightings yet", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByText("No sightings yet.")).toBeVisible();
	await expect(page.getByText("0 points")).toBeVisible();
});

test("the collection totals the score and counts each airport's sightings", async ({ page }) => {
	await page.goto("/");
	await record(page, "EDI");
	await record(page, "EDI");
	await record(page, "EDN");

	await expect(page.getByText("270 points", { exact: true })).toBeVisible();
	await expect(entry(page, "EDI")).toContainText("Edinburgh Airport");
	await expect(entry(page, "EDI")).toContainText("×2");
	await expect(entry(page, "EDN")).toContainText("Yedinka Airport");
	await expect(entry(page, "EDN")).toContainText("×1");
	// The airport that has scored most first: EDN's one airstrip sighting beats EDI's two.
	await expect(page.getByRole("listitem").first()).toContainText("EDN");
	await expect(entry(page, "EDI").getByRole("link", { name: "Edinburgh Airport" })).toHaveAttribute(
		"href",
		"https://ourairports.com/airports/EGPH/",
	);

	// Kept on the device.
	await page.reload();
	await expect(page.getByText("270 points", { exact: true })).toBeVisible();
	await expect(entry(page, "EDI")).toContainText("×2");
});

test("the home screen shows the top five airports, and the full collection finds the rest", async ({
	page,
}) => {
	test.slow();
	await page.goto("/");
	for (let code of ["EDI", "EDA", "EDB", "EDE", "EDL", "EDN"]) await record(page, code);

	// EDI and EDL, both major hubs, tie on points; EDI was seen longer ago, so it's left off.
	await expect(page.getByRole("listitem")).toHaveCount(5);
	await expect(entry(page, "EDI")).toBeHidden();
	await page.getByRole("button", { name: "See all 6 airports" }).click();

	await expect(page.getByRole("heading", { name: "Your collection" })).toBeVisible();
	await expect(page.getByRole("listitem")).toHaveCount(6);
	await page.getByLabel("Find an airport").fill("edinburgh");
	await expect(page.getByRole("listitem")).toHaveCount(1);
	await expect(entry(page, "EDI")).toContainText("Edinburgh Airport");

	await page.getByRole("button", { name: "Back" }).click();
	await expect(page.getByRole("button", { name: "See all 6 airports" })).toBeVisible();
});

test("sightings recorded before the collection kept summaries still count", async ({ page }) => {
	// Stores sightings the way the app used to: version 1 of the database, one entry per sighting.
	// It's done from a page that doesn't start the app, so the app opens the database after.
	await page.goto("/favicon.svg");
	await page.evaluate(async () => {
		let thumbnail = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
		let old = [
			{ code: "EDI", tier: "Major hub", points: 10, seenAt: new Date("2026-11-01T09:00:00Z") },
			{ code: "BRR", tier: "Regional", points: 50, seenAt: new Date("2026-11-02T09:00:00Z") },
			{ code: "EDI", tier: "Major hub", points: 10, seenAt: new Date("2026-11-03T09:00:00Z") },
		];
		let db = await new Promise<IDBDatabase>((resolve, reject) => {
			let request = indexedDB.open("airport-code-hunt");
			request.addEventListener("upgradeneeded", () =>
				request.result.createObjectStore("sightings"),
			);
			request.addEventListener("success", () => resolve(request.result));
			request.addEventListener("error", () => reject(request.error));
		});
		let transaction = db.transaction("sightings", "readwrite");
		for (let sighting of old) {
			let id = crypto.randomUUID();
			transaction.objectStore("sightings").put({ id, ...sighting, thumbnail }, id);
		}
		await new Promise((resolve) => transaction.addEventListener("complete", resolve));
		db.close();
	});

	await page.goto("/");
	await expect(page.getByText("70 points", { exact: true })).toBeVisible();
	await expect(entry(page, "EDI")).toContainText("×2");
	await expect(entry(page, "BRR")).toContainText("×1");
	await record(page, "EDI");
	await expect(page.getByText("80 points", { exact: true })).toBeVisible();
	await expect(entry(page, "EDI")).toContainText("×3");
});
