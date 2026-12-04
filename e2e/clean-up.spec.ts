import { expect, test, type Page } from "@playwright/test";

// Snaps a fixture sign and crops it to the letters, at about (520, 410)–(800, 560) in each 1200×900 fixture.
async function snapAndCrop(page: Page, fixture: string) {
	await page.goto("/");
	await page.getByLabel("Snap a code").setInputFiles(`e2e/fixtures/${fixture}`);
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
}

// The average brightness of an image on the page, 0 black to 255 white.
async function brightness(page: Page, name: string) {
	let image = page.getByRole("img", { name, exact: true });
	await expect(image).toBeVisible();
	return image.evaluate((img: HTMLImageElement) => {
		let canvas = document.createElement("canvas");
		canvas.width = img.naturalWidth;
		canvas.height = img.naturalHeight;
		let context = canvas.getContext("2d")!;
		context.drawImage(img, 0, 0);
		let { data } = context.getImageData(0, 0, canvas.width, canvas.height);
		let total = 0;
		for (let i = 0; i < data.length; i += 4) total += data[i];
		return total / (data.length / 4);
	});
}

test("a light-on-dark sign is cleaned up to dark letters on light", async ({ page }) => {
	await snapAndCrop(page, "gla-sign.jpg");
	expect(await brightness(page, "Your crop")).toBeLessThan(120);
	expect(await brightness(page, "Your crop, cleaned up for reading")).toBeGreaterThan(180);
});

test("a dark-on-light sign stays dark letters on light", async ({ page }) => {
	await snapAndCrop(page, "edi-sign.jpg");
	expect(await brightness(page, "Your crop, cleaned up for reading")).toBeGreaterThan(180);
});
