import { expect, test } from "@playwright/test";

test("a narrow screen can check out, inspect the pantry and delete a purchase", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto("/");
  const click = async (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await click("Try register");
  await click("Add item");
  await click(/Blueberries/);
  await click("Scan shopper code");
  await click(/Send receipt.*37.04/);
  await expect(page.getByText("Receipt saved", { exact: true })).toBeVisible();
  await click("4 matching deals");
  await expect(page.locator(".offer")).toHaveCount(4);
  await click("Matched");
  await expect(page.locator(".offer")).toHaveCount(6);
  await click("Pantry");
  await click("7 days");
  await click(/Oat milk/);
  await expect(page.getByText("Units bought per week")).toBeVisible();
  await click("I ran out today");
  await expect(page.getByText("1 date logged")).toBeVisible();
  await page.reload();
  await click("Pantry");
  await click(/Oat milk/);
  await click("Undo today’s entry");
  await expect(page.getByText("1 date logged")).toHaveCount(0);
  await click("Receipts");
  await page.getByRole("searchbox").fill("Verve");
  await click(/Grove Market.*37.04/);
  await click("Delete receipt");
  await click("Delete permanently");
  await expect(page.getByText("$37.04")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
test("retry a checkout whose first response was lost without duplicating a purchase", async ({
  page,
}) => {
  await page.goto("/");
  const attempts: string[] = [];
  await page.route("**/api/checkout", async (route) => {
    attempts.push(route.request().postData() ?? "");
    if (attempts.length === 1) {
      await route.fetch();
      await route.abort();
    } else await route.continue();
  });
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Scan shopper code" }).click();
  await page.getByRole("button", { name: /Send receipt/ }).click();
  await page.getByRole("button", { name: "Retry delivery" }).click();
  await expect(page.getByText("Receipt delivered")).toBeVisible();
  expect(attempts).toHaveLength(2);
  expect(attempts[0]).toBe(attempts[1]);
  await page.getByRole("button", { name: "New sale" }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Receipts", exact: true }).click();
  await expect(page.getByText("24 receipts")).toBeVisible();
});

test("the displayed code fits inside its visible card on phones and desktop", async ({ page }) => {
  await page.goto("/");
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 820 });
    await expect(page.locator(".qr canvas")).toBeVisible();
    const fits = await page.locator(".qr").evaluate((frame) => {
      const image = frame.querySelector("canvas");
      return (
        image && image.clientWidth <= frame.clientWidth && image.clientHeight <= frame.clientHeight
      );
    });
    expect(fits).toBe(true);
  }
});
