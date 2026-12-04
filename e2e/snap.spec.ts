import { expect, test } from "@playwright/test";

test("taking a photo shows it, and the player can retake it", async ({ page }) => {
	await page.goto("/");
	await page.getByLabel("Snap a code").setInputFiles("e2e/fixtures/edi-sign.jpg");
	let photo = page.getByRole("img", { name: "What you snapped" });
	await expect(photo).toBeVisible();
	await expect(photo).toHaveJSProperty("naturalWidth", 1200);

	await page.getByRole("button", { name: "Retake" }).click();
	await expect(photo).toBeHidden();
	await expect(page.getByText("Snap a code")).toBeVisible();
});
