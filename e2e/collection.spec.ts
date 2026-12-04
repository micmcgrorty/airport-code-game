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
	await page.getByRole("button", { name: "Snap another" }).click();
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
