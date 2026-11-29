import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

// Instant feedback on frequent actions (optimistic toggles). Local Supabase only (tests/e2e/env.ts).

const slowWrites = (page: Page, table: string, ms: number) =>
  page.route(`**/rest/v1/${table}**`, async (route) => {
    if (route.request().method() !== "GET") await new Promise((r) => setTimeout(r, ms));
    await route.continue();
  });

test.describe.serial("instant feedback", () => {
  test.use({ storageState: "tests/e2e/.auth/interactions.json" });

  test("setup: a yes/no habit and a task for today", async ({ page, problems }) => {
    await page.goto("/habits?new=habit");
    await page.fill("#name", "Tap test");
    await page.getByRole("button", { name: "Create", exact: true }).click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await page.goto("/tasks?new=task");
    await page.fill("#title", "Quick task");
    await page.getByRole("button", { name: "Create", exact: true }).click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    void problems;
  });

  test("a habit toggle shows its new state before the server answers", async ({ page, problems }) => {
    await page.goto("/dashboard");
    await slowWrites(page, "habit_logs", 1500);
    const t0 = Date.now();
    await page.getByRole("button", { name: "Complete Tap test" }).click();
    await expect(page.getByRole("button", { name: "Undo Tap test" })).toBeVisible({ timeout: 1000 });
    expect(Date.now() - t0).toBeLessThan(1000); // well before the 1.5 s write finishes
    await page.waitForLoadState("networkidle");
    await page.reload();
    await expect(page.getByRole("button", { name: "Undo Tap test" })).toBeVisible(); // persisted
    void problems;
  });

  test("a second click during a save is not lost: the last click wins", async ({ page, problems }) => {
    await page.goto("/dashboard");
    await slowWrites(page, "habit_logs", 800);
    await page.getByRole("button", { name: "Undo Tap test" }).click();
    await page.getByRole("button", { name: "Complete Tap test" }).click(); // while the first write is in flight
    await expect(page.getByRole("button", { name: "Undo Tap test" })).toBeVisible();
    await page.waitForTimeout(2500);
    await page.reload();
    await expect(page.getByRole("button", { name: "Undo Tap test" })).toBeVisible(); // DB matches the last click
    void problems;
  });

  test("a task check is instant and stays in sync with Tasks", async ({ page, problems }) => {
    await page.goto("/tasks");
    await page.getByRole("tab", { name: /^All/ }).click();
    await slowWrites(page, "task_completions", 1200);
    const row = page.locator("main div[role=button]", { hasText: "Quick task" }).first();
    await row.getByRole("button", { name: "Mark as done" }).click();
    await expect(row.getByRole("button", { name: "Mark as not done" })).toBeVisible({ timeout: 800 });
    await expect(page.getByText("Task completed")).toBeVisible();
    await page.reload();
    await page.getByRole("tab", { name: /Completed/ }).click();
    await expect(page.getByText("Quick task")).toBeVisible();
    void problems;
  });
});

test.describe("instant feedback — failures", () => {
  test.use({ storageState: "tests/e2e/.auth/interactions.json", expectedConsoleErrors: [/status of 500/] });

  test("a failed save reverts the toggle and says why", async ({ page, problems }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("button", { name: "Undo Tap test" })).toBeVisible();
    await page.route("**/rest/v1/habit_logs**", (route) =>
      route.request().method() === "GET" ? route.continue() : route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "Simulated outage" }) }),
    );
    await page.getByRole("button", { name: "Undo Tap test" }).click();
    await expect(page.getByText("Simulated outage")).toBeVisible();
    await expect(page.getByRole("button", { name: "Undo Tap test" })).toBeVisible(); // reverted
    await page.unroute("**/rest/v1/habit_logs**");
    await page.reload();
    await expect(page.getByRole("button", { name: "Undo Tap test" })).toBeVisible(); // nothing changed in the DB
    void problems;
  });
});
