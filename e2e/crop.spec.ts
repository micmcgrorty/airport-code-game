import { expect, test } from "@playwright/test";

test("the player drags a box around the letters to crop the photo", async ({ page }) => {
	await page.goto("/");
	await page.getByLabel("Snap a code").setInputFiles("e2e/fixtures/edi-sign.jpg");
	let photo = page.getByRole("img", { name: "What you snapped" });
	await expect(photo).toBeVisible();
	let readButton = page.getByRole("button", { name: "Read the letters" });
	await expect(readButton).toBeDisabled();

	// The fixture is 1200×900, with "EDI" at about (520, 410)–(800, 560).
	let shown = (await photo.boundingBox())!;
	let onScreen = (x: number, y: number) =>
		[shown.x + (x * shown.width) / 1200, shown.y + (y * shown.height) / 900] as const;
	await page.mouse.move(...onScreen(520, 410));
	await page.mouse.down();
	await page.mouse.move(...onScreen(800, 560), { steps: 5 });
	await page.mouse.up();
	await readButton.click();

	let crop = page.getByRole("img", { name: "Your crop", exact: true });
	await expect(crop).toBeVisible();
	let size = await crop.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]);
	// Within a pixel or two: the drag is made in screen pixels, which are bigger than the photo's.
	expect(Math.abs(size[0] - 280)).toBeLessThanOrEqual(3);
	expect(Math.abs(size[1] - 150)).toBeLessThanOrEqual(3);
});

test("drawing a box dims the photo around it, not the rest of the page", async ({ page }) => {
	await page.goto("/");
	await page.getByLabel("Snap a code").setInputFiles("e2e/fixtures/edi-sign.jpg");
	let photo = page.getByRole("img", { name: "What you snapped" });
	await expect(photo).toBeVisible();
	let title = page.getByRole("heading", { name: "Airport Code Hunt" });
	let before = await title.screenshot();

	let shown = (await photo.boundingBox())!;
	await page.mouse.move(shown.x + shown.width * 0.4, shown.y + shown.height * 0.4);
	await page.mouse.down();
	await page.mouse.move(shown.x + shown.width * 0.6, shown.y + shown.height * 0.6, { steps: 5 });
	await page.mouse.up();

	expect(await title.screenshot()).toEqual(before);
});
