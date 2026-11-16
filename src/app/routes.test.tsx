import { render, screen, waitFor } from "@testing-library/react"
import { createMemoryRouter, RouterProvider } from "react-router"
import { describe, expect, it } from "vitest"

import { Providers } from "@/app/providers"
import { routes } from "@/app/router"
import { G, SERVICE_IA_ID, USER_SALES_ID, uuid } from "@/testing/mocks/data/ids"
import { signIn } from "@/testing/mocks/db"

const DHL = uuid(G.company, 2)

/** The whole app (sidebar included) on a memory router, signed in as the sales user. */
function mount(path: string) {
  signIn(USER_SALES_ID)
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />, { wrapper: Providers })
  return router
}

const location = (router: ReturnType<typeof createMemoryRouter>) =>
  router.state.location.pathname + router.state.location.search

describe("the five pages render inside the shell", () => {
  it.each([
    ["/", "Home"],
    ["/leads", "Leads"],
    ["/companies", "Companies"],
    ["/auto-signals", "Auto signals"],
    ["/dashboard", "Dashboard"],
  ])("%s shows the %s page", async (path, title) => {
    mount(`${path}?service=${SERVICE_IA_ID}`)
    expect(
      await screen.findByRole("heading", { level: 1, name: title })
    ).toBeInTheDocument()
    // The sidebar is the only place to pick a service: five main items, one switcher.
    expect(screen.getByText("You are selling")).toBeInTheDocument()
    expect(screen.queryByRole("tablist", { name: "Service" })).toBeNull()
  })

  it("/companies/:id shows the lead card", async () => {
    mount(`/companies/${DHL}?service=${SERVICE_IA_ID}`)
    expect(
      await screen.findByRole("heading", { level: 1, name: "DHL Group" })
    ).toBeInTheDocument()
    expect(await screen.findByTestId("score-strip")).toBeInTheDocument()
  })
})

describe("old addresses redirect", () => {
  it.each([
    ["/today", "/dashboard"],
    ["/activity", "/dashboard"],
    ["/runs", "/dashboard"],
    ["/prospects?tier=hot", "/leads?tier=hot"],
    ["/leads/new", "/leads?filters=1"],
    ["/accounts", "/companies"],
    ["/accounts/discover", "/companies?find=1"],
    ["/companies/discover", "/companies?find=1"],
    ["/runs/abc-123", "/leads?run=abc-123"],
    ["/alerts", "/auto-signals"],
    ["/home", "/"],
  ])("%s → %s", async (from, to) => {
    const router = mount(from)
    await waitFor(() => expect(location(router)).toBe(to))
  })
})
