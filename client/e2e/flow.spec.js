import { expect, test } from "@playwright/test";
import fs from "fs";
const SHOTS = "../docs/screenshots";
fs.mkdirSync(SHOTS, { recursive: true });
const photo = { name: "fix.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64") };
const login = async (page, name) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(`${name}@civiclens.demo`);
  await page.getByLabel("Password").fill("Demo@12345");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).not.toHaveURL(/login/);
};
const logout = (page) => page.getByRole("button", { name: "Log out" }).click();
test("report, assign, fix and confirm, live across roles", async ({ page, browser }) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await expect(async () => { const r = await page.request.get("http://localhost:5099/api/issues"); expect((await r.json()).total).toBe(60); }).toPass({ timeout: 60000 });
  await page.goto("/login");
  await page.screenshot({ path: `${SHOTS}/login.png` });
  await login(page, "citizen");
  await expect(page.getByText("Latest reports")).toBeVisible();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SHOTS}/dashboard.png` });
  const fill = async () => {
    await page.getByRole("link", { name: "Report an issue" }).first().click();
    await page.getByLabel("Title").fill("Huge pothole at the junction");
    await page.getByLabel("Description").fill("Dangerous pothole on the road, caused an accident");
    await page.locator(".leaflet-container").click({ position: { x: 60, y: 60 } });
  };
  await fill();
  await page.getByRole("button", { name: "Suggest category" }).click();
  await expect(page.getByText("Suggested: Roads, High")).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/report.png`, fullPage: true });
  await page.getByRole("button", { name: "Submit report" }).click();
  await expect(page).toHaveURL(/issues\/[a-f\d]{24}/);
  const url = page.url();
  await fill();
  await page.getByRole("button", { name: "Submit report" }).click();
  await expect(page.getByText("Already reported nearby?")).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/duplicates.png`, fullPage: true });

  const admin = await (await browser.newContext()).newPage();
  await login(admin, "admin");
  await page.goto(url);
  await admin.goto(url);
  await admin.getByRole("button", { name: "Verify" }).click();
  await expect(page.locator("ol").getByText("Verified")).toBeVisible(); // live update, no reload
  await admin.getByLabel("Choose an officer").selectOption({ label: "Roads Officer" });
  await admin.getByRole("button", { name: "Assign", exact: true }).click();
  await expect(admin.locator("ol").getByText("Assigned")).toBeVisible();
  await logout(admin);
  await login(admin, "roads");
  await admin.goto(url);
  await admin.getByRole("button", { name: "Start work" }).click();
  await admin.getByLabel("Photo of the fix (required)").setInputFiles(photo);
  await admin.getByRole("button", { name: "Mark resolved" }).click();
  await page.getByRole("button", { name: "Yes, close it" }).click();
  await expect(page.locator("ol").getByText("Closed")).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/issue.png`, fullPage: true });

  await logout(admin);
  await login(admin, "admin");
  for (const p of ["analytics", "map", "issues", "officers"]) {
    await admin.goto(`/${p}`);
    await admin.waitForTimeout(2500);
    await admin.screenshot({ path: `${SHOTS}/${p}.png` });
  }
  await admin.goto("/map");
  await admin.getByRole("button", { name: "Heatmap" }).click();
  await expect(admin.locator(".leaflet-overlay-pane canvas, .leaflet-heatmap-layer").first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/report");
  await page.getByLabel("Language").selectOption("te");
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: `${SHOTS}/mobile-telugu.png` });
  expect(errors).toEqual([]);
});
