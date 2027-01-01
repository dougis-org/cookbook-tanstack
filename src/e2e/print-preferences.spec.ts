import { test, expect } from "@bgotink/playwright-coverage";
import type { Browser, Locator, Page } from "@playwright/test";
import { ObjectId } from "mongodb";
import { login, registerAndLogin } from "./helpers/auth";
import { gotoAndWaitForHydration } from "./helpers/app";
import {
  addRecipeToCookbook,
  createCookbook,
  getUniqueCookbookName,
} from "./helpers/cookbooks";
import { withMongoDb } from "./helpers/db";
import { submitRecipeForm, getUniqueRecipeName } from "./helpers/recipes";

const EMAIL_PATTERN = /^[^\s@$]+@[^\s@$]+\.[^\s@$]+$/;

// Query-boundary check: only plain email strings reach a Mongo filter.
function assertEmail(value: unknown): string {
  if (typeof value !== "string" || !EMAIL_PATTERN.test(value)) {
    throw new Error("Expected a plain email string for the Mongo filter");
  }
  return value;
}

async function findUserByEmail(email: string) {
  const safeEmail = assertEmail(email);
  return withMongoDb((db) => db.collection("user").findOne({ email: { $eq: safeEmail } }));
}

async function updateUserByEmail(
  email: string,
  update: { $set?: Record<string, unknown>; $unset?: Record<string, ""> },
) {
  const safeEmail = assertEmail(email);
  await withMongoDb((db) => db.collection("user").updateOne({ email: { $eq: safeEmail } }, update));
}

const PLACEMENT_KEYS = [
  "printCategory",
  "printDifficulty",
  "printServings",
  "printPrepTime",
  "printCookTime",
] as const;

const ALL_NONE = Object.fromEntries(PLACEMENT_KEYS.map((k) => [k, "none"]));
const UNSET_PLACEMENTS = Object.fromEntries(PLACEMENT_KEYS.map((k) => [k, ""])) as Record<string, "">;

// Registers a user, creates one recipe per label and a cookbook holding them all.
async function seedCookbook(
  browser: Browser,
  opts: { userName?: string; labels: string[]; recipe: Record<string, string> },
) {
  const page = await browser.newPage();
  const { email, password } = await registerAndLogin(page, { name: opts.userName });
  const recipeNames: string[] = [];
  for (const label of opts.labels) {
    const name = getUniqueRecipeName(label);
    recipeNames.push(name);
    await gotoAndWaitForHydration(page, "/recipes/new");
    await submitRecipeForm(page, { name, ingredients: "Flour", instructions: "Mix", ...opts.recipe });
    await page.waitForURL(/\/recipes\/[a-f0-9-]+$/);
  }
  const { cookbookId } = await createCookbook(page, getUniqueCookbookName(opts.labels[0]));
  for (const name of recipeNames) {
    await addRecipeToCookbook(page, name);
  }
  await page.close();
  return { email, password, cookbookId };
}

async function openCookbookPrint(page: Page, creds: { email: string; password: string }, cookbookId: string) {
  await login(page, creds.email, creds.password);
  await gotoAndWaitForHydration(page, `/cookbooks/${cookbookId}/print?displayonly=1`);
  await page.emulateMedia({ media: "print" });
  return page.locator(".cookbook-recipe-section");
}

// Covers the print-preferences change (#597): a user with a print preference
// turned off must have the corresponding section absent from print output,
// on both the single-recipe print view and the cookbook print view.
test.describe("Print preferences suppress sections from print output", () => {
  let recipeId: string;
  let cookbookId: string;
  let email: string;
  let password: string;

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const creds = await registerAndLogin(page);
    email = creds.email;
    password = creds.password;

    const recipeName = getUniqueRecipeName("PrintPrefsRecipe");
    await gotoAndWaitForHydration(page, "/recipes/new");
    await submitRecipeForm(page, {
      name: recipeName,
      ingredients: "Flour\nSugar",
      instructions: "Mix and bake",
    });
    await page.waitForURL(/\/recipes\/[a-f0-9-]+$/);
    recipeId = page.url().split("/recipes/")[1];

    const cookbookName = getUniqueCookbookName("PrintPrefsCookbook");
    const cookbook = await createCookbook(page, cookbookName);
    cookbookId = cookbook.cookbookId;
    await addRecipeToCookbook(page, recipeName);

    await updateUserByEmail(email, { $set: { printShowInstructions: false } });

    await page.close();
  });

  test("suppressed section absent from print DOM on single-recipe print view", async ({ page }) => {
    await login(page, email, password);
    await gotoAndWaitForHydration(page, `/recipes/${recipeId}`);
    await page.emulateMedia({ media: "print" });

    const heading = page.getByRole("heading", { name: "Instructions" });
    await expect(heading).toBeHidden();

    await page.emulateMedia({ media: "screen" });
    await expect(heading).toBeVisible();
  });

  test("suppressed section absent from print DOM on cookbook print view", async ({ page }) => {
    await login(page, email, password);
    await gotoAndWaitForHydration(page, `/cookbooks/${cookbookId}/print?displayonly=1`);
    await page.emulateMedia({ media: "print" });

    const section = page.locator(".cookbook-recipe-section").first();
    const heading = section.getByRole("heading", { name: "Instructions" });
    await expect(heading).toBeHidden();

    await page.emulateMedia({ media: "screen" });
    await expect(heading).toBeVisible();
  });
});

// Covers per-element header/footer placement (#699): Prep in the header,
// Category in the footer, both print-only.
test.describe("Print placement puts elements in header line and footer row", () => {
  let recipeId: string;
  let email: string;
  let password: string;

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const creds = await registerAndLogin(page);
    email = creds.email;
    password = creds.password;

    await gotoAndWaitForHydration(page, "/recipes/new");
    await submitRecipeForm(page, {
      name: getUniqueRecipeName("PlacementRecipe"),
      ingredients: "Flour",
      instructions: "Mix",
      prepTime: "15",
      category: "Desserts",
    });
    await page.waitForURL(/\/recipes\/[a-f0-9-]+$/);
    recipeId = page.url().split("/recipes/")[1];

    await updateUserByEmail(email, {
      $set: { ...ALL_NONE, printCategory: "footer", printPrepTime: "header" },
    });
    await page.close();
  });

  test("print shows Prep in header and category in footer; screen shows neither extra element", async ({ page }) => {
    await login(page, email, password);
    await gotoAndWaitForHydration(page, `/recipes/${recipeId}`);

    const header = page.getByTestId("print-meta-line");
    const footer = page.getByTestId("print-footer-row");

    await page.emulateMedia({ media: "print" });
    await expect(header).toBeVisible();
    await expect(header).toContainText("Prep: 15m");
    await expect(footer).toBeVisible();
    await expect(footer).toContainText("Desserts");

    await page.emulateMedia({ media: "screen" });
    await expect(header).toBeHidden();
    await expect(footer).toBeHidden();
  });
});

// Covers user-defined print order (#753): reorder on /account, save, reload,
// and the footer follows the saved order (Servings left, Prep center, Category right).
test.describe("Print element order", () => {
  test("keyboard reorder persists and drives the footer order", async ({ page }) => {
    await registerAndLogin(page);
    await gotoAndWaitForHydration(page, "/recipes/new");
    await submitRecipeForm(page, {
      name: getUniqueRecipeName("OrderRecipe"),
      ingredients: "Flour",
      instructions: "Mix",
      prepTime: "15",
      servings: "4",
      category: "Desserts",
    });
    await page.waitForURL(/\/recipes\/[a-f0-9-]+$/);
    const recipeUrl = page.url();

    await gotoAndWaitForHydration(page, "/account");
    const rowLabels = () =>
      page
        .getByRole("radiogroup", { name: / placement$/ })
        .evaluateAll((els) => els.map((el) => (el.getAttribute("aria-label") ?? "").replace(" placement", "")));
    expect(await rowLabels()).toEqual(["Prep time", "Cook time", "Servings", "Difficulty", "Category"]);

    for (const label of ["Prep time", "Servings", "Category"]) {
      await page.getByRole("radiogroup", { name: `${label} placement` }).getByRole("radio", { name: "Footer" }).click();
    }

    const handle = page.getByRole("button", { name: "Reorder Servings" });
    const dragStatus = page.getByRole("status").and(page.locator('[aria-live="assertive"]'));
    await handle.focus();
    await page.keyboard.press("Space");
    await expect(dragStatus).toHaveText("Servings is over Servings.");
    await page.keyboard.press("ArrowUp");
    await expect(dragStatus).toHaveText("Servings is over Cook time.");
    await page.keyboard.press("ArrowUp");
    await expect(dragStatus).toHaveText("Servings is over Prep time.");
    await page.keyboard.press("Space");
    await expect.poll(rowLabels).toEqual(["Servings", "Prep time", "Cook time", "Difficulty", "Category"]);

    await page.getByRole("button", { name: /save changes/i }).click();
    await expect(page.getByTestId("settings-success")).toBeVisible();

    await page.reload();
    await expect(page.getByRole("button", { name: "Reorder Servings" })).toBeVisible();
    await expect.poll(rowLabels).toEqual(["Servings", "Prep time", "Cook time", "Difficulty", "Category"]);

    await gotoAndWaitForHydration(page, recipeUrl);
    await page.emulateMedia({ media: "print" });
    const items = page.getByTestId("print-footer-row").getByTestId("print-footer-item");
    await expect(items).toHaveText(["Serves: 4", "Prep: 15m", "Desserts"]);
    const aligns = await items.evaluateAll((els) => els.map((el) => getComputedStyle(el).textAlign));
    expect(aligns).toEqual(["left", "center", "right"]);
  });
});

// Touch drag of the reorder handle at mobile width (design.md Risks: PointerSensor
// plus a touch-none handle must work without a TouchSensor).
test.describe("Print element order on touch devices", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("dragging a handle with touch reorders the rows", async ({ page }) => {
    await registerAndLogin(page);
    await gotoAndWaitForHydration(page, "/account");
    const rowLabels = () =>
      page
        .getByRole("radiogroup", { name: / placement$/ })
        .evaluateAll((els) => els.map((el) => (el.getAttribute("aria-label") ?? "").replace(" placement", "")));

    const handle = page.getByRole("button", { name: "Reorder Prep time" });
    const target = page.getByTestId("print-order-row-printServings");
    await handle.scrollIntoViewIfNeeded();
    const from = await handle.boundingBox();
    const to = await target.boundingBox();
    expect(from).not.toBeNull();
    expect(to).not.toBeNull();
    const x = from!.x + from!.width / 2;
    const y = from!.y + from!.height / 2;
    const endY = to!.y + to!.height / 2;

    const cdp = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", ty?: number) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y: ty ?? y }],
      });
    await touch("touchStart");
    for (let i = 1; i <= 12; i++) {
      await touch("touchMove", y + ((endY - y) * i) / 12);
    }
    const dragStatus = page.getByRole("status").and(page.locator('[aria-live="assertive"]'));
    await expect(dragStatus).toHaveText("Prep time is over Servings.");
    await touch("touchEnd");

    await expect.poll(rowLabels).toEqual(["Cook time", "Servings", "Prep time", "Difficulty", "Category"]);
  });
});


// Covers cookbook print (#699, PR 3): header items, footer items and #N per
// recipe, with the footer row inside its recipe section and never split.
// Playwright cannot apply the `@page cookbook-page` margins to a screen
// viewport, so "no clipping" is asserted as: the row is fully inside its
// recipe section box, its content is not overflowing, and break-inside is avoid.
test.describe("Cookbook print shows header, footer and #N per recipe", () => {
  let creds: { email: string; password: string };
  let cookbookId: string;

  test.beforeAll(async ({ browser }) => {
    const seeded = await seedCookbook(browser, {
      labels: ["CbPlacementA", "CbPlacementB"],
      recipe: { prepTime: "15", servings: "4", category: "Desserts" },
    });
    ({ cookbookId } = seeded);
    creds = seeded;
    await updateUserByEmail(creds.email, {
      $set: { ...ALL_NONE, printCategory: "footer", printPrepTime: "header", printServings: "footer" },
    });
  });

  test("each recipe prints header items, footer items and its #N without clipping", async ({ page }) => {
    const sections = await openCookbookPrint(page, creds, cookbookId);
    await expect(sections).toHaveCount(2);

    for (let i = 0; i < 2; i++) {
      const section = sections.nth(i);
      const footer = section.getByTestId("print-footer-row");

      await expect(section.getByTestId("print-meta-line")).toContainText("Prep: 15m");
      await expect(footer).toHaveCount(1);
      await expect(footer).toBeVisible();
      await expect(footer).toContainText("Serves: 4");
      await expect(footer).toContainText("Desserts");
      await expect(footer.getByTestId("cookbook-recipe-position-label")).toHaveText(`#${i + 1}`);
      const items = footer.getByTestId("print-footer-item");
      await expect(items).toHaveCount(3);
      const tracks = await footer.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
      expect(tracks).toBe(3);
      const widths = await items.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
      expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
      const aligns = await items.evaluateAll((els) => els.map((el) => getComputedStyle(el).textAlign));
      expect(aligns).toEqual(["left", "center", "right"]);
      await expect(footer).toHaveCSS("break-inside", "avoid");

      const sectionBox = await section.boundingBox();
      const footerBox = await footer.boundingBox();
      expect(sectionBox).not.toBeNull();
      expect(footerBox).not.toBeNull();
      expect(footerBox!.x).toBeGreaterThanOrEqual(sectionBox!.x - 1);
      expect(footerBox!.x + footerBox!.width).toBeLessThanOrEqual(sectionBox!.x + sectionBox!.width + 1);
      expect(footerBox!.y + footerBox!.height).toBeLessThanOrEqual(sectionBox!.y + sectionBox!.height + 1);
      expect(await footer.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(false);
    }
  });
});

// Four footer cells (Prep, Serves, Category, #N): left, left, right, right.
test.describe("Cookbook print footer with four columns", () => {
  let creds: { email: string; password: string };
  let cookbookId: string;

  test.beforeAll(async ({ browser }) => {
    const seeded = await seedCookbook(browser, {
      labels: ["CbFourCols"],
      recipe: { prepTime: "15", servings: "4", category: "Desserts" },
    });
    ({ cookbookId } = seeded);
    creds = seeded;
    await updateUserByEmail(creds.email, {
      $set: { ...ALL_NONE, printPrepTime: "footer", printServings: "footer", printCategory: "footer" },
    });
  });

  test("prints four equal columns aligned left, left, right, right with #N last", async ({ page }) => {
    const section = (await openCookbookPrint(page, creds, cookbookId)).first();
    const footer = section.getByTestId("print-footer-row");
    const items = footer.getByTestId("print-footer-item");
    await expect(items).toHaveCount(4);
    await expect(items.nth(3).getByTestId("cookbook-recipe-position-label")).toHaveText("#1");
    expect(await footer.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length)).toBe(4);
    const aligns = await items.evaluateAll((els) => els.map((el) => getComputedStyle(el).textAlign));
    expect(aligns).toEqual(["left", "left", "right", "right"]);
  });
});

// Footer column layouts beyond the three- and four-column cases: two columns,
// six columns (all five elements plus #N), and a long item widening its column.
test.describe("Cookbook print footer column layouts", () => {
  // One unbroken word: a 1fr track only grows to its content's min-content, so wrapping text would not widen it.
  const LONG_CATEGORY = `Unbroken${"x".repeat(56)}${Date.now()}`;
  type Seeded = { email: string; password: string; cookbookId: string };
  let longCb: Seeded; // category is one very long word
  let normalCb: Seeded; // all five elements with ordinary-length values

  const footerFor = async (page: Page, cb: Seeded, placements: Record<string, string>) => {
    await updateUserByEmail(cb.email, { $set: { ...ALL_NONE, ...placements } });
    const section = (await openCookbookPrint(page, cb, cb.cookbookId)).first();
    return section.getByTestId("print-footer-row");
  };
  const aligns = (footer: Locator) =>
    footer.getByTestId("print-footer-item").evaluateAll((els) => els.map((el) => getComputedStyle(el).textAlign));
  const widths = (footer: Locator) =>
    footer.getByTestId("print-footer-item").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
  const trackCount = (footer: Locator) =>
    footer.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  const overflows = (footer: Locator) => footer.evaluate((el) => el.scrollWidth > el.clientWidth);

  test.beforeAll(async ({ browser }) => {
    await withMongoDb((db) =>
      db.collection("classifications").insertOne({
        name: LONG_CATEGORY,
        slug: `e2e-long-${Date.now()}`,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );
    const recipe = { prepTime: "15", cookTime: "30", servings: "4", difficulty: "medium" };
    longCb = await seedCookbook(browser, { labels: ["CbFooterLong"], recipe: { ...recipe, category: LONG_CATEGORY } });
    normalCb = await seedCookbook(browser, { labels: ["CbFooterSix"], recipe: { ...recipe, category: "Desserts" } });
  });

  test.afterAll(async () => {
    await withMongoDb((db) => db.collection("classifications").deleteOne({ name: LONG_CATEGORY }));
  });

  test("one footer element plus #N prints two columns, left then right", async ({ page }) => {
    const footer = await footerFor(page, normalCb, { printPrepTime: "footer" });
    await expect(footer.getByTestId("print-footer-item")).toHaveCount(2);
    expect(await trackCount(footer)).toBe(2);
    expect(await aligns(footer)).toEqual(["left", "right"]);
    await expect(footer.getByTestId("print-footer-item").nth(1)).toHaveText("#1");
  });

  test("all five elements plus #N print six columns, left x3 then right x3, without overflow", async ({ page }) => {
    const footer = await footerFor(page, normalCb, {
      printPrepTime: "footer",
      printCookTime: "footer",
      printServings: "footer",
      printDifficulty: "footer",
      printCategory: "footer",
    });
    const items = footer.getByTestId("print-footer-item");
    await expect(items).toHaveCount(6);
    expect(await trackCount(footer)).toBe(6);
    expect(await aligns(footer)).toEqual(["left", "left", "left", "right", "right", "right"]);
    await expect(items.nth(5)).toHaveText("#1");
    expect(await overflows(footer)).toBe(false);
  });

  test("an item wider than its share widens its own column and the row still fits", async ({ page }) => {
    const footer = await footerFor(page, longCb, { printPrepTime: "footer", printCategory: "footer" });
    await expect(footer.getByTestId("print-footer-item")).toHaveCount(3);
    await expect(footer.getByTestId("print-footer-item").nth(1)).toHaveText(LONG_CATEGORY);
    const [prep, category, pageNo] = await widths(footer);
    expect(category).toBeGreaterThan(prep);
    expect(category).toBeGreaterThan(pageNo);
    expect(await overflows(footer)).toBe(false);
  });
});

// "Added by" is attribution and stays independent of placements (#699).
test.describe("Added by prints in a collaborative cookbook with every element none", () => {
  let creds: { email: string; password: string };
  let cookbookId: string;

  test.beforeAll(async ({ browser }) => {
    const seeded = await seedCookbook(browser, {
      userName: "Olive Owner",
      labels: ["AddedBy"],
      recipe: { prepTime: "15" },
    });
    ({ cookbookId } = seeded);
    creds = seeded;

    const collab = await browser.newPage();
    const collabCreds = await registerAndLogin(collab, { name: "Colin Collab" });
    await collab.close();

    const owner = await findUserByEmail(creds.email);
    const collabUser = await findUserByEmail(collabCreds.email);
    await withMongoDb((db) =>
      db.collection("collaborators").insertOne({
        cookbookId: new ObjectId(cookbookId),
        userId: collabUser!._id,
        role: "viewer",
        addedAt: new Date(),
        addedBy: owner!._id,
        onboarded: true,
      }),
    );
    await updateUserByEmail(creds.email, { $set: ALL_NONE });
  });

  test("header line holds only Added by and footer holds only #N", async ({ page }) => {
    const section = (await openCookbookPrint(page, creds, cookbookId)).first();
    await expect(section.getByTestId("print-meta-line")).toHaveText("Added by: Olive Owner");
    const footer = section.getByTestId("print-footer-row");
    await expect(footer).toHaveText("#1");
    await expect(footer.getByTestId("print-footer-item")).toHaveCount(1);
    await expect(footer.getByTestId("print-footer-item")).toHaveCSS("text-align", "left");
  });
});

// Legacy users have none of the new placement fields (#699).
test.describe("Legacy users keep their header items", () => {
  const recipe = { prepTime: "15", servings: "4", category: "Desserts" };
  let hidden: { email: string; password: string; cookbookId: string };
  let shown: { email: string; password: string; cookbookId: string };

  test.beforeAll(async ({ browser }) => {
    hidden = await seedCookbook(browser, { labels: ["LegacyHidden"], recipe });
    await updateUserByEmail(hidden.email, { $set: { printShowMeta: false }, $unset: UNSET_PLACEMENTS });
    shown = await seedCookbook(browser, { labels: ["LegacyShown"], recipe });
    await updateUserByEmail(shown.email, { $unset: { ...UNSET_PLACEMENTS, printShowMeta: "" } });
  });

  test("printShowMeta false: no meta line, #N still printed", async ({ page }) => {
    const section = (await openCookbookPrint(page, hidden, hidden.cookbookId)).first();
    await expect(section.getByTestId("cookbook-recipe-position-label")).toHaveText("#1");
    await expect(section.getByTestId("print-meta-line")).toHaveCount(0);
  });

  test("meta shown: header has Prep and Serves; footer has Category and #N", async ({ page }) => {
    const section = (await openCookbookPrint(page, shown, shown.cookbookId)).first();
    const header = section.getByTestId("print-meta-line");
    await expect(header).toContainText("Prep: 15m");
    await expect(header).toContainText("Serves: 4");
    await expect(header).not.toContainText("Desserts");
    const footer = section.getByTestId("print-footer-row");
    await expect(footer).toContainText("Desserts");
    await expect(footer.getByTestId("cookbook-recipe-position-label")).toHaveText("#1");
  });
});
