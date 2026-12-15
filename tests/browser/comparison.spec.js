import { test, expect } from "@playwright/test";
test("same demo purchase in both versions survives reload", async ({
  page,
}) => {
  const receipts = [];
  for (const version of ["a", "b"]) {
    await page.setViewportSize({
      width: version === "a" ? 1280 : 390,
      height: 850,
    });
    await page.goto("/compare.html?version=" + version);
    if (version === "b") await page.getByText("Choose a size ↓").click();
    const submit = page.getByText("Place demo order");
    await submit.click();
    await expect(page.getByRole("alert")).toContainText("Choose a size");
    await page.getByLabel("L", { exact: true }).check();
    await expect(page.locator("#summary")).toHaveText("L × 1 · Total $28.00");
    const qty = page.getByLabel("Quantity (1–10)");
    await qty.fill("2");
    await expect(page.locator("#summary")).toHaveText("L × 2 · Total $56.00");
    for (const invalid of ["0", "1.5", "11"]) {
      await qty.fill(invalid);
      await submit.click();
      await expect(page.getByRole("alert")).toContainText("whole number");
      await expect(page.locator("#orders li")).toHaveCount(receipts.length);
    }
    await page.getByLabel("M", { exact: true }).check();
    await qty.fill("1");
    await submit.click();
    const receipt = await page.locator("#details").innerText();
    expect(receipt).toMatch(
      /^TEE-[A-F0-9]{8} · Version [AB] · White tee · M × 1 · \$28\.00$/,
    );
    expect(receipt).toContain("Version " + version.toUpperCase());
    console.log(receipt);
    receipts.unshift(receipt);
    await page.reload();
    await expect(page.locator("#details")).toHaveText(receipt);
    await expect(page.locator("#orders li")).toHaveText(receipts);
  }
});

test("phone shoppers can reopen an earlier receipt after leaving checkout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/build.html#improve");
  await page.locator('a[href="compare.html?version=a"]').first().click();
  await page.getByLabel("L", { exact: true }).check();
  await page.getByLabel("Quantity (1–10)").fill("2");
  await page.getByText("Place demo order").click();
  const receipt = await page.locator("#details").innerText();
  expect(receipt).toContain("L × 2 · $56.00");
  console.log(receipt);
  await page.getByText("Shop again").click();
  await page.getByRole("link", { name: "Order history" }).click();
  await page.reload();
  await expect(page.locator("#orders a")).toHaveText(receipt, {
    timeout: 2000,
  });
  await page.locator("#orders a").click();
  await expect(page.locator("#details")).toHaveText(receipt);
  await page.reload();
  await expect(page.locator("#details")).toHaveText(receipt);
  await expect(page.locator("#orders li")).toHaveCount(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("link", { name: "Build A/B" }).click();
  await expect(page.getByRole("heading", { name: "Build A/B" })).toBeVisible();
});
test("B keeps the draft on a phone and clears it after confirmation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/compare.html?version=b");
  await page.getByText("Choose a size ↓").click();
  await page.getByLabel("L", { exact: true }).check();
  await page.getByLabel("Quantity (1–10)").fill("2");
  await page.reload();
  await expect(page.locator("#draft")).toBeVisible();
  await expect(page.locator("#summary")).toHaveText("L × 2 · Total $56.00");
  await expect(page.locator("#orders li")).toHaveCount(0);
  await page.getByText("Place demo order").click();
  const order = await page.locator("#details").innerText();
  console.log(order);
  expect(order).toContain("Version B · White tee · L × 2 · $56.00");
  await page.reload();
  await expect(page.locator("#details")).toHaveText(order);
  await page.getByText("Shop again").click();
  await page.getByText("Choose a size ↓").click();
  await expect(page.locator("#summary")).toHaveText(
    "Select size × 1 · Total $28.00",
  );
  await page.getByRole("link", { name: "Order history" }).click();
  await page.locator("#orders a").click();
  await expect(page.locator("#details")).toHaveText(order);
  await expect(page.locator("#orders li")).toHaveCount(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
