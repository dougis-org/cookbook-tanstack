import { test, expect } from "@bgotink/playwright-coverage";
import type { Locator, Page } from "@playwright/test";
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

// Tall portrait fixture (1:4). Without the scoped print rule, print.css's global
// `img { height: auto !important }` lets it print at natural height and overlap
// the content below it.
const PORTRAIT_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="800" viewBox="0 0 200 800">' +
  '<rect width="200" height="800" fill="#888"/><rect y="350" width="200" height="100" fill="#c33"/></svg>';
// Served through page.route so the stored URL is a plain https URL.
const PORTRAIT_URL = "https://images.example.test/portrait.svg";

async function servePortraitImage(page: Page) {
  await page.route(PORTRAIT_URL, (route) =>
    route.fulfill({ status: 200, contentType: "image/svg+xml", body: PORTRAIT_SVG }),
  );
}

const CM_TO_PX = 96 / 2.54;
const MIN_HEIGHT = 6 * CM_TO_PX - 1;
const MAX_HEIGHT = 7 * CM_TO_PX + 1;

async function setUserImagePreference(email: string, value: boolean) {
  await withMongoDb((db) =>
    db.collection("user").updateOne({ email: { $eq: email } }, { $set: { printShowImage: value } }),
  );
}

async function waitForImages(page: Page) {
  await page.evaluate(() =>
    Promise.all(
      Array.from(document.images).map((img) =>
        img.complete ? undefined : new Promise((resolve) => img.addEventListener("load", resolve, { once: true })),
      ),
    ),
  );
}

type Box = { x: number; y: number; width: number; height: number };

function intersects(a: Box, b: Box) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

test.describe("Print recipe image (opt-in, fixed height, center crop)", () => {
  let recipeId: string;
  let cookbookId: string;
  let email: string;
  let password: string;

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const creds = await registerAndLogin(page);
    email = creds.email;
    password = creds.password;

    const recipeName = getUniqueRecipeName("PrintImageRecipe");
    await gotoAndWaitForHydration(page, "/recipes/new");
    await submitRecipeForm(page, {
      name: recipeName,
      ingredients: "Flour\nSugar",
      instructions: "Mix the dry ingredients\nAdd the wet ingredients\nBake until golden",
    });
    await page.waitForURL(/\/recipes\/[a-f0-9-]+$/);
    recipeId = page.url().split("/recipes/")[1];

    cookbookId = (await createCookbook(page, getUniqueCookbookName("PrintImageCookbook"))).cookbookId;
    await addRecipeToCookbook(page, recipeName);

    await withMongoDb((db) =>
      db.collection("recipes").updateOne({ _id: new ObjectId(recipeId) }, { $set: { imageUrl: PORTRAIT_URL } }),
    );
    await page.close();
  });

  async function openRecipe(page: Page) {
    await servePortraitImage(page);
    await login(page, email, password);
    await gotoAndWaitForHydration(page, `/recipes/${recipeId}`);
    await page.emulateMedia({ media: "print" });
  }

  async function expectCroppedRowWithoutOverlap(scope: Page | Locator) {
    const row = scope.getByTestId("recipe-print-image");
    const img = row.locator("img");
    await expect(row).toBeVisible();
    const rowBox = await row.boundingBox();
    expect(rowBox).not.toBeNull();
    expect(rowBox!.height).toBeGreaterThanOrEqual(MIN_HEIGHT);
    expect(rowBox!.height).toBeLessThanOrEqual(MAX_HEIGHT);
    await expect(img).toHaveCSS("object-fit", "cover");
    await expect(img).toHaveCSS("object-position", "50% 50%");
    await expect(row).toHaveCSS("break-inside", "avoid");

    const imgBox = await img.boundingBox();
    expect(imgBox!.height).toBeLessThanOrEqual(rowBox!.height + 1);

    const titleBox = await scope.getByRole("heading", { level: 1 }).first().boundingBox();
    expect(rowBox!.y).toBeGreaterThanOrEqual(titleBox!.y + titleBox!.height - 1);
    for (const name of ["Ingredients", "Instructions"]) {
      const headingBox = await scope.getByRole("heading", { name }).first().boundingBox();
      expect(intersects(rowBox!, headingBox!)).toBe(false);
      expect(headingBox!.y).toBeGreaterThanOrEqual(rowBox!.y + rowBox!.height - 1);
    }
  }

  test("preference on: fixed-height centered crop row below the title, no overlap", async ({ page }) => {
    await setUserImagePreference(email, true);
    await openRecipe(page);
    await waitForImages(page);

    await expect(page.getByTestId("recipe-detail-image")).toBeHidden();
    await expectCroppedRowWithoutOverlap(page);
  });

  test("preference off: no image and no reserved space in print", async ({ page }) => {
    await setUserImagePreference(email, false);
    await openRecipe(page);

    await expect(page.getByTestId("recipe-print-image")).toHaveCount(0);
    await expect(page.getByTestId("recipe-detail-image")).toBeHidden();
    await expect(page.getByRole("img", { name: /PrintImageRecipe/ })).toBeHidden();
  });

  test("preference on: cookbook print uses the same layout", async ({ page }) => {
    await setUserImagePreference(email, true);
    await servePortraitImage(page);
    await login(page, email, password);
    await gotoAndWaitForHydration(page, `/cookbooks/${cookbookId}/print?displayonly=1`);
    await page.emulateMedia({ media: "print" });
    await waitForImages(page);

    await expectCroppedRowWithoutOverlap(page.locator(".cookbook-recipe-section").first());
  });
});
