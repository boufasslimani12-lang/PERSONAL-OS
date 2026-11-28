import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

// Languages — independent workspaces per language. Local Supabase only (tests/e2e/env.ts).

const kpis = (page: Page, lang: string) => page.getByRole("region", { name: `${lang} this week` });
const kpi = (page: Page, lang: string, label: string) => kpis(page, lang).locator("div.rounded-xl", { hasText: label });
const card = (page: Page, lang: string) => page.getByRole("list", { name: "Your languages" }).locator("li", { has: page.getByRole("heading", { name: lang, exact: true }) });
const skillRow = (page: Page, skill: string) => page.getByRole("list", { name: "Skills" }).locator("li", { has: page.getByRole("heading", { name: skill, exact: true }) });
const dialog = (page: Page) => page.locator("dialog[open]").last();
const create = (page: Page) => dialog(page).getByRole("button", { name: "Create", exact: true }).click();

async function openLanguage(page: Page, lang: string) {
  await page.goto("/languages");
  await card(page, lang).getByRole("link", { name: `Open ${lang}` }).click();
  await expect(page).toHaveURL(/\/languages\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1, name: lang })).toBeVisible();
}

async function addLanguage(page: Page, name: string, current: string, target: string) {
  await page.getByRole("button", { name: "Add language" }).first().click();
  await page.fill("#name", name);
  await page.selectOption("#current_level", current);
  await page.selectOption("#target_level", target);
  await page.fill("#weekly_goal_minutes", "60");
  await create(page);
  await expect(card(page, name)).toBeVisible();
}

test.describe.serial("languages", () => {
  // Own fresh account (created in global-setup) so exact counts are stable.
  test.use({ storageState: "tests/e2e/.auth/languages.json" });

  test("overview: add two languages, each gets its own workspace", async ({ page, problems }) => {
    await page.goto("/languages");
    await expect(page.getByText("Add a language you're learning")).toBeVisible();
    await addLanguage(page, "English", "A2", "B2");
    await addLanguage(page, "French", "A1", "B1");
    await expect(card(page, "English")).toContainText("A2 now · target B2");
    await expect(card(page, "English")).toContainText("2 levels to go");
    await expect(card(page, "French")).toContainText("A1 now · target B1");

    await openLanguage(page, "English");
    await expect(kpi(page, "English", "Sessions")).toContainText("0");
    await expect(kpi(page, "English", "Reviews due")).toContainText("add words to start");
    // never-assessed skills say so — no invented levels
    await expect(page.getByRole("list", { name: "Skills" }).getByText("Not assessed")).toHaveCount(6);
    await expect(page.getByRole("region", { name: "Next learning step" })).toContainText("Log your first session");
    await expect(page.getByText("Insights appear once you log sessions")).toBeVisible();
    void problems;
  });

  test("sessions and weekly goals update only the selected language", async ({ page, problems }) => {
    await openLanguage(page, "English");
    await page.getByRole("button", { name: "Edit goals" }).click();
    await page.fill("#weekly_goal_sessions", "2");
    await page.fill("#weekly_goal_words", "2");
    await page.selectOption("#focus_skill", "speaking");
    await page.fill("#focus_skill_minutes", "30");
    await dialog(page).getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("0 of 4 met this week")).toBeVisible();

    await page.getByRole("button", { name: "Log session" }).first().click();
    await page.selectOption("#skill", "speaking");
    await page.fill("#duration_minutes", "45");
    await page.selectOption("#activity", "speaking_practice");
    await create(page);
    await expect(kpi(page, "English", "Practice time")).toContainText("45m");
    await expect(kpi(page, "English", "Sessions")).toContainText("1");
    await expect(page.getByText("1 of 4 met this week")).toBeVisible(); // focus: 45/30 met
    await expect(skillRow(page, "Speaking")).toContainText("45m practised in 14 days");
    await expect(page.getByText("You completed 1 learning session this week (45m).")).toBeVisible();

    // French is untouched
    await openLanguage(page, "French");
    await expect(kpi(page, "French", "Practice time")).toContainText("0m");
    await expect(kpi(page, "French", "Sessions")).toContainText("0 total");
    await expect(page.getByText("No goals set").or(page.getByText("0 of 1 met this week"))).toBeVisible();
    await page.getByRole("tab", { name: /Sessions/ }).click();
    await expect(page.getByText("No sessions yet")).toBeVisible();

    // overview reflects per-language numbers
    await page.goto("/languages");
    await expect(card(page, "English")).toContainText("45m / 1h");
    await expect(card(page, "French")).toContainText("0m / 1h");
    void problems;
  });

  test("vocabulary: add, review with spaced repetition, mark learned — per language", async ({ page, problems }) => {
    await openLanguage(page, "English");
    await page.getByRole("tab", { name: /Vocabulary/ }).click();
    for (const [term, meaning] of [["to thrive", "s'épanouir"], ["meanwhile", "pendant ce temps"]]) {
      await page.getByRole("button", { name: "Add word" }).first().click();
      await page.fill("#term", term);
      await page.fill("#translation", meaning);
      await create(page);
      await expect(page.locator("main li", { hasText: term })).toBeVisible();
    }
    await expect(kpi(page, "English", "Vocabulary")).toContainText("2");
    await expect(kpi(page, "English", "Reviews due")).toContainText("2");
    await expect(page.getByRole("region", { name: "Next learning step" })).toContainText("Review 2 words");

    await page.getByRole("button", { name: "Review 2" }).click();
    for (let i = 0; i < 2; i++) {
      await dialog(page).getByRole("button", { name: "Show answer" }).click();
      await dialog(page).getByRole("button", { name: "Remembered" }).click();
    }
    await expect(page.getByText("Review complete — 2 of 2 remembered")).toBeVisible();
    await expect(kpi(page, "English", "Reviews due")).toContainText("All caught up");
    await expect(kpi(page, "English", "Vocabulary")).toContainText("2 reviewed · 0 learned");

    await page.getByRole("button", { name: "Mark meanwhile as learned" }).click();
    await expect(kpi(page, "English", "Vocabulary")).toContainText("1 learned");
    await page.getByLabel("Filter by status").selectOption("learned");
    await expect(page.locator("main ul li", { hasText: "to thrive" })).toHaveCount(0);
    await page.getByLabel("Search vocabulary").fill("thrive");
    await page.getByLabel("Filter by status").selectOption("");
    await expect(page.locator("main ul li", { hasText: "to thrive" })).toBeVisible();
    await expect(page.locator("main ul li", { hasText: "meanwhile" })).toHaveCount(0);

    await openLanguage(page, "French");
    await expect(kpi(page, "French", "Vocabulary")).toContainText("0");
    void problems;
  });

  test("assessments: levels only change on an explicit decision", async ({ page, problems }) => {
    await openLanguage(page, "English");
    await page.getByRole("tab", { name: /Assessments/ }).click();
    await page.getByRole("button", { name: "Record assessment" }).first().click();
    await page.selectOption("#skill", "speaking");
    await page.selectOption("#level", "");
    await create(page);
    await expect(dialog(page)).toContainText("Enter a level or a score");
    await page.selectOption("#level", "A1");
    await create(page);
    await expect(skillRow(page, "Speaking")).toContainText("A1");
    await expect(skillRow(page, "Speaking")).toContainText("Needs attention"); // below the A2 overall level
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("English");
    await expect(page.locator("main header")).toContainText("Current A2"); // unchanged

    // an overall assessment without "apply" leaves the level alone
    await page.getByRole("button", { name: "Assess level" }).click();
    await page.selectOption("#level", "B1");
    await page.fill("#score", "72");
    await page.fill("#max_score", "100");
    await create(page);
    await expect(page.locator("main header")).toContainText("Current A2");
    await expect(page.getByText("B1 · 72/100").first()).toBeVisible();

    // …and with "apply" it becomes the current level
    await page.getByRole("button", { name: "Assess level" }).click();
    await page.selectOption("#level", "B1");
    await dialog(page).getByLabel("Set this as my current level").check();
    await create(page);
    await expect(page.getByText("Current level set to B1")).toBeVisible();
    await expect(page.locator("main header")).toContainText("Current B1");
    await expect(page.getByText("Next milestone")).toBeVisible();

    await openLanguage(page, "French");
    await expect(page.getByRole("list", { name: "Skills" }).getByText("Not assessed")).toHaveCount(6);
    void problems;
  });

  test("history filters and honest trends", async ({ page, problems }) => {
    await openLanguage(page, "English");
    await page.getByRole("button", { name: "Log session" }).first().click();
    await page.selectOption("#skill", "listening");
    await page.fill("#duration_minutes", "20");
    await create(page);
    await page.getByRole("tab", { name: /Sessions/ }).click();
    await expect(page.getByText("2 sessions · 1h 5m")).toBeVisible();
    await page.getByRole("group", { name: "Filter sessions" }).getByRole("combobox").selectOption("listening");
    await expect(page.getByText("1 session · 20m")).toBeVisible();
    await page.getByRole("tab", { name: "Trends" }).click();
    // sessions in one week only → no practice charts, but vocabulary growth is real data
    await expect(page.getByText("Practice charts appear after sessions in at least two different weeks.")).toBeVisible();
    await expect(page.getByText("Vocabulary growth")).toBeVisible();
    void problems;
  });

  test("unknown or foreign ids are not found", async ({ page }) => {
    // (the app shell streams a loading state first, so check the rendered page rather than the status code)
    for (const path of ["/languages/00000000-0000-4000-8000-000000000000", "/languages/not-a-uuid"]) {
      await page.goto(path);
      await expect(page.getByText("This page doesn't exist.")).toBeVisible();
    }
  });

  test("another account cannot open this language", async ({ page, browser }) => {
    await openLanguage(page, "English");
    const url = page.url();
    const other = await browser.newContext({ storageState: "tests/e2e/.auth/user.json" });
    const p2 = await other.newPage();
    await p2.goto(url);
    await expect(p2.getByText("This page doesn't exist.")).toBeVisible();
    await expect(p2.getByText("English")).toHaveCount(0);
    await other.close();
  });

  test("the language dashboard fits a phone", async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: "tests/e2e/.auth/languages.json", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await openLanguage(page, "English");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await page.goto("/languages");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    await ctx.close();
  });
});
