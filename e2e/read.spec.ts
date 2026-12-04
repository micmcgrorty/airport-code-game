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

// The first scan loads the text reader, so it gets longer than the usual 5 seconds.
const READ_TIMEOUT = 30_000;

test("reads the three letters on a sign, with the reader served from the site itself", async ({
	page,
	baseURL,
}) => {
	let elsewhere: string[] = [];
	page.on("request", (request) => {
		let url = new URL(request.url());
		if (url.protocol.startsWith("http") && url.origin !== new URL(baseURL!).origin) {
			elsewhere.push(request.url());
		}
	});
	await snapAndCrop(page, "edi-sign.jpg", [520, 410, 800, 560]);
	await expect(page.getByLabel("Third letter")).toHaveValue("I", { timeout: READ_TIMEOUT });
	await expect(page.getByLabel("First letter")).toHaveValue("E");
	await expect(page.getByLabel("Second letter")).toHaveValue("D");
	expect(elsewhere).toEqual([]);
});

test("reads light letters on a dark sign", async ({ page }) => {
	await snapAndCrop(page, "gla-sign.jpg", [480, 410, 840, 565]);
	await expect(page.getByLabel("Third letter")).toHaveValue("A", { timeout: READ_TIMEOUT });
	await expect(page.getByLabel("First letter")).toHaveValue("G");
	await expect(page.getByLabel("Second letter")).toHaveValue("L");
});

test("reads slanted light letters on a coloured label, like a drinks can", async ({ page }) => {
	await snapAndCrop(page, "bru-label.jpg", [415, 355, 815, 545]);
	await expect(page.getByLabel("Third letter")).toHaveValue("U", { timeout: READ_TIMEOUT });
	await expect(page.getByLabel("First letter")).toHaveValue("B");
	await expect(page.getByLabel("Second letter")).toHaveValue("R");
});
