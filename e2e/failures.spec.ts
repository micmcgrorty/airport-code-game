import { expect, test, type Page } from "@playwright/test";

// Snaps a 1200×900 fixture sign and crops it to the letters, which are at [left, top, right, bottom].
async function snapAndCrop(page: Page, fixture: string, [left, top, right, bottom]: number[]) {
	await page.goto("/");
	await page.getByLabel("Snap a code").setInputFiles(`e2e/fixtures/${fixture}`);
	let photo = page.getByRole("img", { name: "What you snapped" });
	await expect(photo).toBeVisible();
	let shown = (await photo.boundingBox())!;
	let onScreen = (x: number, y: number) =>
		[shown.x + (x * shown.width) / 1200, shown.y + (y * shown.height) / 900] as const;
	await page.mouse.move(...onScreen(left, top));
	await page.mouse.down();
	await page.mouse.move(...onScreen(right, bottom), { steps: 5 });
	await page.mouse.up();
	await page.getByRole("button", { name: "Read the letters" }).click();
}

// These tests fail requests with page.route, which can't see requests the service worker answers.
test.use({ serviceWorkers: "block" });

const EDI = [520, 410, 800, 560];
// The first scan loads the text reader, so it gets longer than the usual 5 seconds.
const READ_TIMEOUT = 30_000;

test("a longer word doesn't count, and the player can crop again", async ({ page }) => {
	await snapAndCrop(page, "edinburgh-sign.jpg", [350, 420, 965, 560]);
	await expect(page.getByText("That reads as EDINBURGH, which is 9 letters.")).toBeVisible({
		timeout: READ_TIMEOUT,
	});
	await page.getByRole("button", { name: "Crop again" }).click();
	await expect(page.getByRole("img", { name: "What you snapped" })).toBeVisible();
	await expect(page.getByRole("button", { name: "Read the letters" })).toBeDisabled();
});

test("if the text reader can't load, the player can try again", async ({ page }) => {
	await page.route("**/ocr/**/eng.traineddata.gz", (route) => route.abort("internetdisconnected"));
	await snapAndCrop(page, "edi-sign.jpg", EDI);
	await expect(page.getByText("Couldn't load the text reader.")).toBeVisible({
		timeout: READ_TIMEOUT,
	});

	await page.unroute("**/ocr/**/eng.traineddata.gz");
	await page.getByRole("button", { name: "Try again" }).click();
	await expect(page.getByLabel("Third letter")).toHaveValue("I", { timeout: READ_TIMEOUT });
});

test("if the airports can't load, the player can try again", async ({ page }) => {
	await page.route("**/airports.json", (route) => route.fulfill({ status: 503 }));
	await snapAndCrop(page, "edi-sign.jpg", EDI);
	await expect(page.getByText("Couldn't load the airports.")).toBeVisible({
		timeout: READ_TIMEOUT,
	});

	await page.unroute("**/airports.json");
	await page.getByRole("button", { name: "Try again" }).click();
	await expect(page.getByRole("heading", { name: "Edinburgh Airport" })).toBeVisible();
});
