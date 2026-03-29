import { test, expect } from "../fixtures"
import { createSdk, serverNamePattern, sessionPath } from "../utils"
import { cleanupTestProject, createTestProject } from "../actions"

test("home renders and shows core entrypoints", async ({ page }) => {
  await page.goto("/")
  const nav = page.locator('[data-component="sidebar-nav-desktop"]')

  await expect(page.getByRole("button", { name: "Open project" }).first()).toBeVisible()
  await expect(nav.getByText("No projects open")).toBeVisible()
  await expect(nav.getByText("Open a project to get started")).toBeVisible()
  await expect(page.getByRole("button", { name: serverNamePattern })).toBeVisible()
})

test("server picker dialog opens from home", async ({ page }) => {
  await page.goto("/")

  const trigger = page.getByRole("button", { name: serverNamePattern })
  await expect(trigger).toBeVisible()
  await trigger.click()

  const dialog = page.getByRole("dialog")
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole("textbox").first()).toBeVisible()
})

test("shows recent sessions in the fixed sidebar rail box", async ({ page }) => {
  const directory = await createTestProject()

  try {
    const sdk = createSdk(directory)
    const session = await sdk.session.create({ title: "E2E Test Session" }).then((x) => x.data)
    if (!session) throw new Error("Failed to create recent session")

    await page.route("**/experimental/session*", async (route) => {
      const url = new URL(route.request().url())
      if (url.searchParams.get("roots") !== "true") return route.continue()
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            ...session,
            project: null,
          },
        ]),
      })
    })

    await page.goto("/")
    const tile = page.getByRole("button", { name: "Recent sessions" })
    await expect(tile).toBeVisible()
    await tile.click()

    await expect(page.getByText("Recent sessions")).toBeVisible()

    const item = page.getByRole("link", { name: /E2E Test Session/ })
    await expect(item).toBeVisible()
    await item.click()
    await expect(page).toHaveURL(sessionPath(directory, session.id))
  } finally {
    await cleanupTestProject(directory)
  }
})
