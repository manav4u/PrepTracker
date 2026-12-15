import { test, expect } from "@playwright/test";
import { TOURS, TOUR_VERSION } from "../lib/tours";

// The guide is a single native dialog with every tip at once, opened
// automatically on Home only. Each test gets a fresh context, so the storage
// clear below runs once per context and the welcome behaves like a first visit.
async function seed(page: any) {
  await page.addInitScript((version: string) => {
    if (!sessionStorage.getItem("qa-fresh")) {
      sessionStorage.setItem("qa-fresh", "yes");
      localStorage.removeItem(version);
    }
    localStorage.setItem("pt_ga_consent", "denied");
    localStorage.setItem(
      "sppu_profile",
      JSON.stringify({
        name: "Aarya",
        setupComplete: true,
        selectedSubjects: ["m1", "phy"],
        theme: "dark",
        examDates: { m1: "2026-11-05", phy: "2026-11-08" },
      })
    );
  }, TOUR_VERSION);
}

async function quiet(page: any, path: string) {
  await page.goto(path);
  await page.waitForTimeout(900);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("dialog[open]")).toHaveCount(0);
}

test("first visit shows every Home tip at once, other screens stay quiet", async ({
  page,
}) => {
  await seed(page);
  await page.goto("/app");

  const guide = page.getByRole("dialog");
  await expect(guide).toBeVisible();
  await expect(guide.getByRole("heading", { name: "Start here" })).toBeVisible();
  await expect(guide).toContainText(TOURS.home.intro);
  for (const tip of TOURS.home.steps) {
    await expect(guide.getByRole("heading", { name: tip.title })).toBeVisible();
    await expect(guide).toContainText(tip.body);
  }

  await page.getByRole("button", { name: "Got it", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(
    await page.evaluate(
      (v) => JSON.parse(localStorage.getItem(v) || "{}").home,
      TOUR_VERSION
    )
  ).toBe("done");

  for (const path of ["/app/tasks", "/app/resources", "/app/settings"]) {
    await quiet(page, path);
    await expect(
      page.getByRole("button", { name: /^Replay .* walkthrough$/ })
    ).toBeVisible();
  }
});

test("settings walkthroughs open only the chosen guide and keep the screen", async ({
  page,
}) => {
  await seed(page);
  await page.goto("/app/settings");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page
    .getByRole("button", { name: TOURS.plan.name, exact: true })
    .click();
  const guide = page.getByRole("dialog");
  await expect(guide).toBeVisible();
  await expect(
    guide.getByRole("heading", { name: `Using ${TOURS.plan.name}` })
  ).toBeVisible();
  await expect(guide).not.toContainText("Using Review");
  expect(new URL(page.url()).searchParams.get("tab")).toBe("plan");

  await page.getByRole("button", { name: "Got it", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect
    .poll(() => new URL(page.url()).searchParams.get("tour"))
    .toBeNull();
  expect(new URL(page.url()).pathname).toBe("/app/revise");
  expect(new URL(page.url()).searchParams.get("tab")).toBe("plan");
});

test("review and plan stay distinct, prompts can be switched off, consent comes first", async ({
  page,
}) => {
  await seed(page);

  await quiet(page, "/app/revise");
  await page
    .getByRole("button", { name: "Replay Review walkthrough" })
    .click();
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: "Using Review" })
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await quiet(page, "/app/revise?tab=plan");
  await page
    .getByRole("button", { name: `Replay ${TOURS.plan.name} walkthrough` })
    .click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("heading", { name: `Using ${TOURS.plan.name}` })
  ).toBeVisible();
  await page.getByRole("button", { name: "Close guide" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.goto("/app/settings");
  const optOut = page.getByRole("checkbox", {
    name: "Show the Home welcome on my first visit",
  });
  await expect(optOut).toBeChecked();
  await optOut.uncheck();
  expect(
    await page.evaluate(
      (v) => JSON.parse(localStorage.getItem(v) || "{}").prompts,
      TOUR_VERSION
    )
  ).toBe("off");

  // A page without the seeding init script, so the consent banner can appear.
  const fresh = await page.context().newPage();
  await fresh.goto("/app");
  await fresh.evaluate((v) => {
    localStorage.removeItem(v);
    localStorage.removeItem("pt_ga_consent");
  }, TOUR_VERSION);
  await fresh.reload();
  await expect(
    fresh.getByRole("region", { name: "Cookie consent" })
  ).toBeVisible();
  await expect(fresh.getByRole("dialog")).toHaveCount(0);
  await fresh.getByRole("button", { name: "Reject", exact: true }).click();
  await expect(fresh.getByRole("dialog")).toBeVisible();
  await fresh.close();
});
