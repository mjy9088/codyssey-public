import { expect, type Page, test } from "@playwright/test";

test("keeps browser-normalized login redirects on the application origin", async ({
  page,
}) => {
  // Given: an external-looking backslash path reaches the login form.
  await page.goto("/login?next=%2F%5Cattacker.invalid");
  await page.getByLabel("Username").fill("reader");
  await page.getByLabel("Password").fill("correct-horse-battery-staple");

  // When: valid credentials submit the untrusted next path.
  await page.getByRole("button", { name: "Sign in" }).click();

  // Then: the browser remains on the application root instead of normalizing externally.
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText("Demo Reader")).toBeVisible();
});

test("returns a signed-in visitor to the requested protected page", async ({
  page,
}) => {
  await page.goto("/books");
  await page.getByLabel("Username").fill("reader");
  await page.getByLabel("Password").fill("correct-horse-battery-staple");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/books$/);
  await expect(page.getByText("Demo Reader")).toBeVisible();
});

test("redirects protected visitors and starts a member session", async ({
  page,
}) => {
  // Given: a signed-out browser requests protected showcase and catalog routes.
  await page.goto("/showcase");
  await expect(page).toHaveURL(/\/login\?next=\/showcase$/);
  await page.goto("/books");

  // When: the visitor submits invalid credentials.
  await expect(page).toHaveURL(/\/login\?next=\/books$/);
  await page.getByLabel("Username").fill("reader");
  await page.getByLabel("Password").fill("incorrect-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  // Then: authentication fails without exposing the protected page.
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);

  // When: the visitor submits the seeded member credentials.
  await page.getByLabel("Username").fill("reader");
  await page.getByLabel("Password").fill("correct-horse-battery-staple");
  await page.getByRole("button", { name: "Sign in" }).click();

  // Then: the requested catalog opens with the member shell.
  await expect(page).toHaveURL(/\/books$/);
  await expect(page.getByText("Demo Reader")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Demo Reader")).toBeVisible();
  const catalogNavigation = page.getByRole("link", {
    name: "Catalog",
    exact: true,
  });
  await catalogNavigation.click();
  await expect(catalogNavigation).toHaveAttribute("aria-current", "page");

  // When: the member requests a catalog record that does not exist.
  await page.goto("/books/999999");

  // Then: a recovery-oriented missing-record page is rendered.
  await expect(page).toHaveURL(/\/books\/999999$/);
  await expect(
    page.getByRole("heading", { name: "This book is not on the shelf." }),
  ).toBeVisible();
  await expect(page.getByText("Demo Reader")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();

  // When: the member opens the authenticated component reference.
  await page.goto("/showcase");

  // Then: reusable controls, records, and states render in the member shell.
  await expect(
    page.getByRole("heading", { name: "Folio interface showcase." }),
  ).toBeVisible();
  await expect(page.getByText("Demo Reader")).toBeVisible();

  // When: the member signs out through the rendered session control.
  await page.getByRole("button", { name: "Sign out" }).click();

  // Then: the session is invalidated and protected routes require authentication again.
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/books");
  await expect(page).toHaveURL(/\/login\?next=\/books$/);
});

async function signIn(page: Page) {
  await page.goto("/login?next=/books");
  await page.getByLabel("Username").fill("reader");
  await page.getByLabel("Password").fill("correct-horse-battery-staple");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/books$/);
}

test("rejects a login with an altered form token and accepts a fresh form", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByLabel("Username").fill("reader");
  await page.getByLabel("Password").fill("correct-horse-battery-staple");
  await page
    .locator('input[name="csrf_token"]')
    .evaluate((input: HTMLInputElement) => {
      const signatureStart = input.value.lastIndexOf(".") + 1;
      const replacement = input.value[signatureStart] === "A" ? "B" : "A";
      input.value =
        input.value.slice(0, signatureStart) +
        replacement +
        input.value.slice(signatureStart + 1);
    });
  const posted = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      new URL(response.url()).pathname === "/login",
  );
  await page.getByRole("button", { name: "Sign in" }).click();
  expect((await posted).status()).toBe(403);
  await page.goto("/books");
  await expect(page).toHaveURL(/\/login\?next=\/books$/);
  await signIn(page);
});

test("binds logout to the active session and rejects replay of its old cookie", async ({
  browser,
  page,
}) => {
  await signIn(page);
  const other = await browser.newContext({
    baseURL: new URL(page.url()).origin,
  });
  try {
    const otherPage = await other.newPage();
    await signIn(otherPage);
    const logoutToken = otherPage.locator(
      'form[action="/logout"] input[name="csrf_token"]',
    );
    const rejected = await page.request.post("/logout", {
      form: { csrf_token: await logoutToken.inputValue() },
      maxRedirects: 0,
    });
    expect(rejected.status()).toBe(403);
    await page.reload();
    await expect(page).toHaveURL(/\/books$/);

    const oldCookie = (await page.context().cookies()).find(
      ({ name }) => name === "folio_session",
    );
    if (!oldCookie) throw new Error("Login did not issue a session cookie");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    expect(
      (await page.context().cookies()).some(
        ({ name }) => name === oldCookie.name,
      ),
    ).toBe(false);

    await page.context().addCookies([oldCookie]);
    await page.goto("/books");
    await expect(page).toHaveURL(/\/login\?next=\/books$/);
    await otherPage.reload();
    await expect(otherPage).toHaveURL(/\/books$/);
  } finally {
    await other.close();
  }
});
