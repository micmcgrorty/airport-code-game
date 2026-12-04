import { expect, test } from "@playwright/test";

test("the home page names the game", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByRole("heading", { name: "Airport Code Hunt" })).toBeVisible();
});
