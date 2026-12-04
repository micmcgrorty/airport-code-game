import { expect, test, type Page } from "@playwright/test";

// Snaps the EDI fixture sign, crops it to the letters and waits for them to be read.
async function snapEdi(page: Page) {
	await page.goto("/");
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
}

test("the player records a sighting and scores its points", async ({ page }) => {
	await snapEdi(page);
	await expect(page.getByLabel("First letter")).toHaveValue("E");
	await expect(page.getByLabel("Second letter")).toHaveValue("D");
	await expect(page.getByRole("heading", { name: "Edinburgh Airport" })).toBeVisible();
	await expect(page.getByText("Ingliston, Edinburgh, United Kingdom")).toBeVisible();
	await expect(page.getByText("Tier 1 of 8")).toBeVisible();
	await expect(page.getByText("Major hub")).toBeVisible();
	await expect(page.getByText("10 points")).toBeVisible();

	await page.getByRole("button", { name: "Record sighting" }).click();
	await expect(page.getByText("+10 points")).toBeVisible();
	await expect(page.getByText("A new airport for your board")).toBeVisible();
	await page.getByRole("button", { name: "Back to your board" }).click();
	await expect(page.getByText("Snap a code")).toBeVisible();
});

test("the player can snap another code straight from the score", async ({ page }) => {
	await snapEdi(page);
	await page.getByRole("button", { name: "Record sighting" }).click();
	await page.getByLabel("Snap another").setInputFiles("e2e/fixtures/gla-sign.jpg");
	await expect(page.getByRole("img", { name: "What you snapped" })).toBeVisible();
});

test("the player fixes a misread letter", async ({ page }) => {
	await snapEdi(page);
	await page.getByLabel("Third letter").fill("N");
	await expect(page.getByRole("heading", { name: "Yedinka Airport" })).toBeVisible();
	await expect(page.getByText("Airstrip")).toBeVisible();
	await expect(page.getByText("250 points")).toBeVisible();
	await page.getByRole("button", { name: "Record sighting" }).click();
	await expect(page.getByText("+250 points")).toBeVisible();
});

test("letters that aren't an airport code can't be recorded", async ({ page }) => {
	await snapEdi(page);
	await page.getByLabel("Third letter").fill("X");
	await expect(page.getByText("EDX isn't an airport code.")).toBeVisible();
	await expect(page.getByRole("button", { name: "Record sighting" })).toBeDisabled();
});
