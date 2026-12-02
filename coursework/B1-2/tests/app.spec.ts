import { readFileSync } from "node:fs"
import { type APIRequestContext, expect, test } from "@playwright/test"
import { documentsUrl, resetDocumentsUrl, rulesUrl } from "./emulator-endpoints"

const baselineRules = readFileSync("firestore.rules", "utf8")
const denyWritesRules = readFileSync("tests/fixtures/firestore-deny-writes.rules", "utf8")

const installRules = async (request: APIRequestContext, content: string) => {
  const response = await request.put(rulesUrl, {
    data: { rules: { files: [{ name: "firestore.rules", content }] } },
  })
  expect(response.ok()).toBeTruthy()
}

const setWriteFailure = (request: APIRequestContext) => installRules(request, denyWritesRules)
const clearWriteFailure = (request: APIRequestContext) => installRules(request, baselineRules)

test.beforeEach(async ({ request }) => {
  await clearWriteFailure(request)
  const response = await request.delete(resetDocumentsUrl)
  expect(response.ok()).toBeTruthy()
})

test.afterEach(async ({ request }) => clearWriteFailure(request))

test("creates, filters, edits, and deletes workshops through the real emulator", async ({
  page,
}) => {
  await page.goto("/workshops")
  await expect(page.getByText("The schedule is clear")).toBeVisible()
  await page.getByRole("button", { name: "Load sample schedule" }).click()
  await expect(page.getByText("5 results")).toBeVisible()

  await page.getByRole("searchbox", { name: "Search workshops" }).fill("denim")
  await expect(page.getByText("1 result")).toBeVisible()
  await page.getByRole("link", { name: "Patch visible denim" }).click()
  await expect(page.getByRole("heading", { name: "Patch visible denim" })).toBeVisible()

  await page.getByRole("link", { name: "Edit" }).click()
  await page.getByLabel("Workshop title").fill("Patch a denim jacket")
  await page.getByRole("button", { name: "Save changes" }).click()
  await expect(page.getByRole("heading", { level: 1, name: "Patch a denim jacket" })).toBeVisible()

  await page.getByRole("button", { name: "Delete" }).click()
  await page.getByRole("button", { name: "Delete permanently" }).click()
  await expect(page.getByRole("heading", { name: "Workshop schedule" })).toBeVisible()
  await expect(page.getByRole("status").filter({ hasText: "Workshop deleted." })).toBeVisible()
  await expect(page.getByText("4 results")).toBeVisible()
  await page.reload()
  await expect(page.getByRole("status")).toHaveCount(0)
})

test("current schedule combines facilitator and status filters and resets pagination", async ({
  page,
}) => {
  await page.goto("/workshops")
  await page.getByRole("button", { name: "Load sample schedule" }).click()
  await expect(page.getByText("5 results", { exact: true })).toBeVisible()
  const pages = page.getByRole("navigation", { name: "Workshop pages" })
  await pages.getByRole("button", { name: "Next" }).click()
  await expect(pages).toContainText("Page 2 of 2")
  await expect(page.getByRole("link", { name: "Patch visible denim" })).toBeVisible()

  const search = page.getByRole("searchbox", { name: "Search workshops" })
  const status = page.getByRole("combobox", { name: "Status" })
  await search.fill("mArA cHeN")
  await expect(page.getByText("1 result", { exact: true })).toBeVisible()
  await expect(page.getByRole("link", { name: "Repair a desk lamp" })).toBeVisible()
  await expect(pages).toContainText("Page 1 of 1")

  await status.selectOption("full")
  await expect(page.getByText("0 results", { exact: true })).toBeVisible()
  await expect(page.getByRole("heading", { name: "No matching workshops" })).toBeVisible()
  await search.clear()
  await expect(page.getByText("1 result", { exact: true })).toBeVisible()
  await expect(page.getByRole("link", { name: "Print a field notebook" })).toBeVisible()
  await status.selectOption("all")
  await expect(pages).toContainText("Page 1 of 2")
})

test("shows validation and creates a workshop from controlled input", async ({ page }) => {
  await page.goto("/workshops")
  await expect(page.getByText("The schedule is clear")).toBeVisible()
  await page.goto("/workshops/new")
  await page.getByRole("button", { name: "Create workshop" }).click()
  await expect(page.getByText("Use at least 3 characters.")).toBeVisible()
  await page.getByLabel("Workshop title").fill("Tune a hand plane")
  await page.getByLabel("Summary").fill("Set the blade and flatten a board edge safely.")
  await page.getByLabel("Facilitator").fill("Ari Moss")
  await page.getByLabel("Location").fill("Wood bench")
  await page.getByLabel("Start date and time").fill("2026-11-12T18:30")
  await page.getByLabel("Capacity").fill("9")
  await page.getByRole("button", { name: "Create workshop" }).click()
  await expect(page.getByRole("heading", { level: 1, name: "Tune a hand plane" })).toBeVisible()
})

test("persists workshop CRUD across browser reloads", async ({ page }) => {
  // Given: a workshop created through the signed-in application and real emulators.
  await page.goto("/workshops")
  await expect(page.getByText("The schedule is clear")).toBeVisible()
  await page.goto("/workshops/new")
  await page.getByLabel("Workshop title").fill("Build a synthetic test jig")
  await page
    .getByLabel("Summary")
    .fill("Assemble a deterministic fixture for local emulator verification.")
  await page.getByLabel("Facilitator").fill("Test Operator")
  await page.getByLabel("Location").fill("Local bench")
  await page.getByLabel("Start date and time").fill("2026-12-10T14:00")
  await page.getByLabel("Capacity").fill("6")
  await page.getByRole("button", { name: "Create workshop" }).click()
  await expect(
    page.getByRole("heading", { level: 1, name: "Build a synthetic test jig" }),
  ).toBeVisible()

  // When: the browser reloads after create and update operations.
  await page.reload()
  await expect(
    page.getByRole("heading", { level: 1, name: "Build a synthetic test jig" }),
  ).toBeVisible()
  await page.getByRole("link", { name: "Edit" }).click()
  await page.getByLabel("Workshop title").fill("Build a persisted test jig")
  await page.getByRole("button", { name: "Save changes" }).click()
  await expect(
    page.getByRole("heading", { level: 1, name: "Build a persisted test jig" }),
  ).toBeVisible()
  await page.reload()

  // Then: Firestore retains the updated record and deletion survives another reload.
  await expect(
    page.getByRole("heading", { level: 1, name: "Build a persisted test jig" }),
  ).toBeVisible()
  await page.getByRole("button", { name: "Delete" }).click()
  await page.getByRole("button", { name: "Delete permanently" }).click()
  await expect(page.getByText("The schedule is clear")).toBeVisible()
  await page.reload()
  await expect(page.getByText("The schedule is clear")).toBeVisible()
})

test("shows a concise recovery message when stored workshop data is invalid", async ({
  page,
  request,
}) => {
  // Given: Firestore contains a document that fails the application's boundary schema.
  const response = await request.patch(`${documentsUrl}/workshops/malformed-fixture`, {
    headers: { Authorization: "Bearer owner" },
    data: {
      fields: {
        startsAt: { stringValue: "2026-12-01T10:00" },
        title: { stringValue: "Malformed fixture" },
      },
    },
  })
  expect(response.ok()).toBeTruthy()

  // When: the list parses data returned by the real Firestore emulator.
  await page.goto("/workshops")

  // Then: implementation details are hidden behind an actionable UI message.
  await expect(page.getByRole("alert")).toContainText("Workshops could not be loaded.")
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible()

  // Given: the invalid fixture is removed through the emulator administration endpoint.
  const cleanupResponse = await request.delete(`${documentsUrl}/workshops/malformed-fixture`, {
    headers: { Authorization: "Bearer owner" },
  })
  expect(cleanupResponse.ok()).toBeTruthy()

  // When: the user retries the failed SDK-backed read.
  await page.getByRole("button", { name: "Try again" }).click()

  // Then: the application recovers without a reload or production-code shortcut.
  await expect(page.getByText("The schedule is clear")).toBeVisible()
})

test("recovers when anonymous authentication initially fails", async ({ page }) => {
  // Given: the anonymous sign-in request cannot reach the Auth emulator.
  const signUpRequest = "**/identitytoolkit.googleapis.com/v1/accounts:signUp**"
  await page.route(signUpRequest, (route) => route.abort("failed"))

  // When: a data-backed route waits for authentication.
  await page.goto("/workshops")

  // Then: the loading state becomes an actionable authentication error.
  await expect(page.getByRole("alert")).toContainText("Authentication is unavailable")
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible()

  // When: connectivity returns and the user retries.
  await page.unroute(signUpRequest)
  await page.getByRole("button", { name: "Try again" }).click()

  // Then: authentication and the pending workshop load both recover.
  await expect(page.getByText("The schedule is clear")).toBeVisible()
})

test("recovers when deleting a workshop initially fails", async ({ page, request }) => {
  // Given: a real emulator workshop is open and Firestore writes are interrupted.
  await page.goto("/workshops")
  await expect(page.getByText("The schedule is clear")).toBeVisible()
  await page.getByRole("button", { name: "Load sample schedule" }).click()
  await expect(page.getByText("5 results")).toBeVisible()
  await page.getByRole("searchbox", { name: "Search workshops" }).fill("denim")
  await page.getByRole("link", { name: "Patch visible denim" }).click()
  await setWriteFailure(request)

  // When: the user confirms deletion.
  await page.getByRole("button", { name: "Delete" }).click()
  await page.getByRole("button", { name: "Delete permanently" }).click()

  // Then: the action resets and explains how to recover.
  await expect(page.getByRole("alert")).toHaveCount(1)
  await expect(page.getByText("Workshop could not be deleted. Try again.")).toBeVisible()
  await expect(page.getByRole("button", { name: "Delete permanently" })).toBeEnabled()

  // When: connectivity returns and the user retries.
  await clearWriteFailure(request)
  await page.getByRole("button", { name: "Delete permanently" }).click()

  // Then: deletion completes normally.
  await expect(page.getByRole("heading", { name: "Workshop schedule" })).toBeVisible()
})

test("recovers when loading the sample schedule initially fails", async ({ page, request }) => {
  // Given: the empty schedule is visible and Firestore writes are interrupted.
  await page.goto("/workshops")
  await expect(page.getByText("The schedule is clear")).toBeVisible()
  await setWriteFailure(request)

  // When: the user loads sample workshops.
  await page.getByRole("button", { name: "Load sample schedule" }).click()

  // Then: the action resets and explains how to recover.
  await expect(page.getByRole("alert")).toContainText("Sample schedule could not be loaded")
  await expect(page.getByRole("button", { name: "Load sample schedule" })).toBeEnabled()

  // When: connectivity returns and the user retries.
  await clearWriteFailure(request)
  await page.getByRole("button", { name: "Load sample schedule" }).click()

  // Then: sample workshops become available.
  await expect(page.getByText("5 results")).toBeVisible()
})

test("all primary routes and the recovery route render", async ({ page }) => {
  for (const [route, heading] of [
    ["/", "Make room for useful work."],
    ["/workshops", "Workshop schedule"],
    ["/workshops/new", "Add a workshop"],
    ["/about", "How Benchbook is put together"],
    ["/missing", "This bench is empty"],
  ] as const) {
    await page.goto(route)
    await expect(page.locator("main")).toBeVisible()
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible()
  }
  await expect(page.getByText("This bench is empty")).toBeVisible()
})
