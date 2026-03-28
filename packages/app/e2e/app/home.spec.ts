import { test, expect } from "../fixtures"
import { serverNamePattern } from "../utils"
import type { E2EWindow } from "../../src/testing/terminal"

test("home renders and shows core entrypoints", async ({ page }) => {
  await page.addInitScript(() => {
    const win = window as E2EWindow
    win.__opencode_e2e = {
      ...win.__opencode_e2e,
      model: { enabled: true },
      prompt: { enabled: true },
      terminal: { enabled: true, terminals: {} }
    }
  })
  await page.goto("/")
  const nav = page.locator('[data-component="sidebar-nav-desktop"]')

  await expect(page.getByRole("button", { name: "Open project" }).first()).toBeVisible()
  await expect(nav.getByText("No projects open")).toBeVisible()
  await expect(nav.getByText("Open a project to get started")).toBeVisible()
  await expect(page.getByRole("button", { name: serverNamePattern })).toBeVisible()
})

test("server picker dialog opens from home", async ({ page }) => {
  await page.addInitScript(() => {
    const win = window as E2EWindow
    win.__opencode_e2e = {
      ...win.__opencode_e2e,
      model: { enabled: true },
      prompt: { enabled: true },
      terminal: { enabled: true, terminals: {} }
    }
  })
  await page.goto("/")

  const trigger = page.getByRole("button", { name: serverNamePattern })
  await expect(trigger).toBeVisible()
  await trigger.click()

  const dialog = page.getByRole("dialog")
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole("textbox").first()).toBeVisible()
})

test("shows recent sessions box when recent global sessions exist", async ({ page }) => {
  const session = {
    id: "ses_123",
    slug: "my-session",
    projectID: "proj_123",
    directory: "/foo/bar",
    title: "E2E Test Session",
    version: "v1",
    time: { created: Date.now(), updated: Date.now() },
  }

  await page.route("**/experimental/session*", async (route) => {
    const url = new URL(route.request().url())
    if (url.searchParams.get("roots") === "true") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([session])
      })
    } else {
      await route.continue()
    }
  })

  await page.addInitScript(() => {
    const win = window as E2EWindow
    win.__opencode_e2e = {
      ...win.__opencode_e2e,
      model: { enabled: true },
      prompt: { enabled: true },
      terminal: { enabled: true, terminals: {} }
    }
  })
  await page.goto("/")
  
  await expect(page.getByText("Recent sessions")).toBeVisible()
  await expect(page.getByRole("button", { name: /E2E Test Session/ })).toBeVisible()
  
  await page.getByRole("button", { name: /E2E Test Session/ }).click()
  await expect(page).toHaveURL(/.*session\/ses_123.*/)
})
