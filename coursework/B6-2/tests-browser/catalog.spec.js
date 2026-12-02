import { expect, test } from "@playwright/test"

test("catalog supports a complete book lifecycle", async ({ page }) => {
  await test.step("Given an empty catalog", async () => {
    await page.goto("/books")
    await expect(page.locator(".catalog")).toHaveCount(0)
  })

  await test.step("When a reader adds and edits a book", async () => {
    await page.getByRole("link", { name: "Add a book" }).first().click()
    await expect(page.getByRole("link", { name: "Cancel" })).toHaveAttribute("href", "/books")
    await page.getByLabel("Title").fill("The Left Hand of Darkness")
    await page.getByLabel("Author").fill("Ursula K. Le Guin")
    await page.getByLabel("Publication year").fill("1969")
    const createResponsePromise = page.waitForResponse(
      (response) => response.request().method() === "POST" && new URL(response.url()).pathname === "/books",
    )
    await page.getByRole("button", { name: "Add to catalog" }).click()
    const createResponse = await createResponsePromise
    expect(createResponse.status()).toBe(303)
    expect(createResponse.headers().location).toMatch(/^\/books\/\d+\?notice=created$/)
    await expect(page).toHaveURL(/\/books\/\d+\?notice=created$/)
    await page.reload()
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("The Left Hand of Darkness")

    await page.getByRole("link", { name: "Edit record" }).click()
    await expect(page.getByRole("link", { name: "Cancel" })).toHaveAttribute("href", "/books")
    await page.getByLabel("Title").fill("The Dispossessed")
    await page.getByLabel("Publication year").fill("1974")
    const updateResponsePromise = page.waitForResponse(
      (response) => response.request().method() === "POST" && /\/books\/\d+\/edit$/.test(new URL(response.url()).pathname),
    )
    await page.getByRole("button", { name: "Save changes" }).click()
    const updateResponse = await updateResponsePromise
    expect(updateResponse.status()).toBe(303)
    expect(updateResponse.headers().location).toMatch(/^\/books\/\d+\?notice=updated$/)
    await page.reload()
  })

  await test.step("Then the updated record can be searched and removed", async () => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("The Dispossessed")
    await page.getByRole("link", { name: "Back to catalog" }).click()
    await page.getByLabel("Search the catalog").fill("Dispossessed")
    await page.getByRole("button", { name: "Search" }).click()
    await expect(page.locator(".book-card")).toHaveCount(1)
    await page.getByRole("link", { name: "The Dispossessed" }).click()
    await page.getByRole("link", { name: "Remove" }).click()
    const deleteResponsePromise = page.waitForResponse(
      (response) => response.request().method() === "POST" && /\/books\/\d+\/delete$/.test(new URL(response.url()).pathname),
    )
    await page.getByRole("button", { name: "Remove book" }).click()
    const deleteResponse = await deleteResponsePromise
    expect(deleteResponse.status()).toBe(303)
    expect(deleteResponse.headers().location).toBe("/books?notice=deleted")
    await expect(page).toHaveURL(/\/books\?notice=deleted$/)
    await expect(page.locator(".catalog")).toHaveCount(0)
    await page.reload()
    await expect(page.locator(".catalog")).toHaveCount(0)
  })
})

test("home entry points and form cancellation are explicit", async ({ page }) => {
  await test.step("Given the rendered home page", async () => {
    await page.goto("/")
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Every good book")
    await expect(page.getByText("Keep a concise record of the titles, authors, and years")).toBeVisible()
    await expect(page.getByRole("link", { name: "Open the catalog" })).toHaveAttribute("href", "/books")
    await expect(page.getByRole("link", { name: "Add your first book" })).toHaveAttribute("href", "/books/new")
  })

  await test.step("When a draft is cancelled", async () => {
    await page.getByRole("link", { name: "Add your first book" }).click()
    await page.getByLabel("Title").fill("Unsaved browser draft")
    await page.getByRole("link", { name: "Cancel" }).click()
  })

  await test.step("Then no record is persisted", async () => {
    await expect(page).toHaveURL(/\/books$/)
    await expect(page.getByText("Unsaved browser draft")).toHaveCount(0)
  })
})

test("invalid input is retained and missing records return 404", async ({ page }) => {
  await test.step("Given a new-book form", async () => {
    await page.goto("/books/new")
  })

  await test.step("When invalid values are submitted", async () => {
    await page.getByLabel("Title").fill("A")
    await page.getByLabel("Author").fill("B")
    await page.getByLabel("Publication year").fill("1200")
    await page.locator("form.book-form").evaluate((form) => {
      form.noValidate = true
    })
    await page.getByRole("button", { name: "Add to catalog" }).click()
  })

  await test.step("Then validation and missing-record states are accessible", async () => {
    await expect(page.getByRole("alert")).toBeVisible()
    await expect(page.getByLabel("Publication year")).toHaveValue("1200")
    const response = await page.goto("/books/999999")
    expect(response?.status()).toBe(404)
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  })
})

test("home and showcase remain usable on a narrow viewport", async ({ page }) => {
  await test.step("Given a phone-sized viewport", async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/")
  })

  await test.step("When the reader navigates the interface reference", async () => {
    await expect(page.getByRole("main")).toBeVisible()
    await page.goto("/showcase")
  })

  await test.step("Then controls fit without horizontal overflow", async () => {
    await expect(page.getByRole("button", { name: "Primary action" })).toBeVisible()
    await expect(page.getByRole("button", { name: "Unavailable action" })).toBeDisabled()
    await expect(page.getByRole("heading", { name: "Your catalog is ready for its first book." })).toBeVisible()
    const viewportFits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    expect(viewportFits).toBe(true)
  })
})

test("mobile catalog search and empty states do not overflow", async ({ page }) => {
  const longQuery = "unbroken-search-term-".repeat(12)

  await test.step("Given an empty catalog on a phone-sized viewport", async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/books")
    await expect(page.getByRole("heading", { name: "Your catalog is ready for its first book." })).toBeVisible()
  })

  await test.step("When a reader searches for a long unmatched title", async () => {
    await page.getByLabel("Search the catalog").fill(longQuery)
    await page.getByRole("button", { name: "Search" }).click()
  })

  await test.step("Then the no-match state and controls fit the viewport", async () => {
    await expect(page.getByRole("heading", { name: "No books match your search." })).toBeVisible()
    await expect(page.getByLabel("Search the catalog")).toHaveValue(longQuery)
    await expect(page.getByRole("link", { name: "Clear search" })).toBeVisible()
    const viewportFits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    expect(viewportFits).toBe(true)
  })
})

test("rejects invalid form tokens without altering the catalog and allows a fresh submission", async ({ page, request }) => {
  const book = { title: "Synthetic request test", author: "Fixture Author", year: "2024" }
  const csrfToken = () => page.locator('input[name="csrf_token"]').getAttribute("value")
  const submit = (path, fields, token) => request.post(path, {
    form: { ...fields, csrf_token: token },
    maxRedirects: 0,
  })

  await page.goto("/books/new")
  const deniedCreate = await submit("/books", book, "invalid-test-token")
  expect(deniedCreate.status()).toBe(403)
  await page.goto("/books?q=Synthetic%20request%20test")
  await expect(page.getByRole("link", { name: book.title, exact: true })).toHaveCount(0)

  await page.goto("/books/new")
  const created = await submit("/books", book, await csrfToken())
  expect(created.status()).toBe(303)
  const detail = new URL(created.headers().location, page.url()).pathname
  const changed = { ...book, title: "Unauthorized replacement" }
  expect((await submit(`${detail}/edit`, changed, "invalid-test-token")).status()).toBe(403)
  expect((await submit(`${detail}/delete`, {}, "invalid-test-token")).status()).toBe(403)
  await page.goto(detail)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(book.title)

  await page.goto(`${detail}/delete`)
  const deleted = await submit(`${detail}/delete`, {}, await csrfToken())
  expect(deleted.status()).toBe(303)
  expect((await page.goto(detail))?.status()).toBe(404)
})
