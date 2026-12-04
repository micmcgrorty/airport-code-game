import { expect, test, type Page } from "@playwright/test";

// Snaps the EDI fixture sign, crops it to the letters, reads them and records the sighting.
async function recordEdi(page: Page) {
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
	await expect(page.getByRole("heading", { name: "Edinburgh Airport" })).toBeVisible({
		timeout: 30_000,
	});
	await page.getByRole("button", { name: "Record sighting" }).click();
	await page.getByRole("button", { name: "Back to your board" }).click();
}

test("can be installed to the home screen", async ({ page }) => {
	await page.goto("/");
	let href = await page.locator('link[rel="manifest"]').getAttribute("href");
	let manifest = await (await page.request.get(href!)).json();
	expect(manifest).toMatchObject({
		name: "Airport Code Hunt",
		display: "standalone",
		start_url: "/",
	});
	expect(manifest.icons).toContainEqual(expect.objectContaining({ sizes: "512x512" }));
});

test("once loaded, the game works offline", async ({ page, context }) => {
	await page.goto("/");
	// The service worker takes control once it has cached the app.
	await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
	// The first scan caches the text reader.
	await recordEdi(page);

	await context.setOffline(true);
	await page.reload();
	await expect(page.getByText("10 points", { exact: true })).toBeVisible();
	await recordEdi(page);
	await expect(page.getByText("20 points", { exact: true })).toBeVisible();
});
