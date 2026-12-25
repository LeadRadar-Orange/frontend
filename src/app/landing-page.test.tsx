import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
import { createMemoryRouter, RouterProvider } from "react-router"
import { beforeEach, describe, expect, it } from "vitest"

import { Providers } from "@/app/providers"
import { routes } from "@/app/router"
import { LANDING_LOCALE_STORAGE_KEY } from "@/features/landing/landing-i18n"
import { USER_SALES_ID } from "@/testing/mocks/data/ids"
import { signIn } from "@/testing/mocks/db"
import { server } from "@/testing/server"

function mount(path: string, authenticated = false) {
  if (authenticated) signIn(USER_SALES_ID)
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />, { wrapper: Providers })
  return router
}

describe("LeadRadar landing page", () => {
  beforeEach(() => {
    window.localStorage.removeItem(LANDING_LOCALE_STORAGE_KEY)
  })

  it("renders the landing page at / for unauthenticated visitors", async () => {
    const router = mount("/")

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /know every account before you call/i,
      })
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/")
    expect(
      screen.getAllByRole("button", { name: "See it in action" }).length
    ).toBeGreaterThan(0)
    expect(
      screen.getAllByRole("button", { name: "Get in touch with us" }).length
    ).toBeGreaterThan(0)

    const partners = screen.getByRole("region", { name: /our partners/i })
    expect(
      within(partners).getAllByText("orange").length
    ).toBeGreaterThanOrEqual(1)

    const signInLinks = screen.getAllByRole("link", { name: "Sign in" })
    expect(signInLinks[0]).toHaveAttribute("href", "/login")
  })

  it("renders the landing page unconditionally at /landing even when signed in", async () => {
    mount("/landing", true)

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /know every account before you call/i,
      })
    ).toBeInTheDocument()
  })

  it("opens the LeadRadar Demo modal with video player and registration form", async () => {
    const user = userEvent.setup()
    mount("/")

    const heroButtons = await screen.findAllByRole("button", {
      name: "See it in action",
    })
    await user.click(heroButtons[0])

    const dialog = await screen.findByRole("dialog")
    expect(
      within(dialog).getByRole("heading", { name: "LeadRadar Demo" })
    ).toBeInTheDocument()
    const video = dialog.querySelector("video")
    expect(video).not.toBeNull()
    expect(video).toHaveAttribute("src", "/brag.mp4")
    expect(
      within(dialog).getByRole("button", { name: "Get in touch with us" })
    ).toBeInTheDocument()
  })

  it("submits the registration request without calling /auth/me afterward", async () => {
    let receivedBody: unknown = null
    let meCalls = 0

    server.use(
      http.get("/api/v1/auth/me", () => {
        meCalls += 1
        return HttpResponse.json(
          { error: { code: "unauthorized", message: "Not signed in" } },
          { status: 401 }
        )
      }),
      http.post("/api/v1/signup/requests", async ({ request }) => {
        receivedBody = await request.json()
        return HttpResponse.json(
          {
            status: "pending",
            message:
              "Registration request received. Our team will be in touch.",
          },
          { status: 201 }
        )
      })
    )

    const user = userEvent.setup()
    mount("/")

    const heroButtons = await screen.findAllByRole("button", {
      name: "See it in action",
    })
    await user.click(heroButtons[0])

    const dialog = await screen.findByRole("dialog")
    const meCallsBeforeSubmit = meCalls

    await user.type(
      within(dialog).getByLabelText("Work email"),
      "maja@nordicgrid.se"
    )
    await user.type(within(dialog).getByLabelText("Company name"), "NordicGrid")
    await user.click(
      within(dialog).getByRole("button", { name: "Get in touch with us" })
    )

    await waitFor(() =>
      expect(
        within(dialog).getByText(
          "Registration request received. Our team will be in touch."
        )
      ).toBeInTheDocument()
    )

    expect(receivedBody).toEqual({
      company_name: "NordicGrid",
      work_email: "maja@nordicgrid.se",
      contact_name: "maja",
      country: "Not provided",
      phone: "Not provided",
      note: "",
    })
    expect(meCalls).toBe(meCallsBeforeSubmit)
  })

  it("shows a friendly message when signup is rate limited (429)", async () => {
    server.use(
      http.post("/api/v1/signup/requests", () =>
        HttpResponse.json(
          {
            error: {
              code: "rate_limited",
              message: "Too many requests",
              details: {},
            },
          },
          { status: 429 }
        )
      )
    )

    const user = userEvent.setup()
    mount("/")

    const heroButtons = await screen.findAllByRole("button", {
      name: "See it in action",
    })
    await user.click(heroButtons[0])

    const dialog = await screen.findByRole("dialog")
    await user.type(
      within(dialog).getByLabelText("Work email"),
      "maja@nordicgrid.se"
    )
    await user.type(within(dialog).getByLabelText("Company name"), "NordicGrid")
    await user.click(
      within(dialog).getByRole("button", { name: "Get in touch with us" })
    )

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      /too many requests right now/i
    )
  })

  it("switches landing page copy between English, Russian, and Romanian", async () => {
    const user = userEvent.setup()
    mount("/")

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /know every account before you call/i,
      })
    ).toBeInTheDocument()

    // Switch to Russian
    await user.click(screen.getByRole("button", { name: "Language" }))
    await user.click(screen.getByRole("menuitemradio", { name: "Русский" }))

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /знайте каждый аккаунт/i,
      })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("region", { name: /наши партнёры/i })
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole("button", { name: "Посмотреть в деле" }).length
    ).toBeGreaterThan(0)

    // Switch to Romanian
    await user.click(screen.getByRole("button", { name: "Язык" }))
    await user.click(screen.getByRole("menuitemradio", { name: "Română" }))

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /cunoaște fiecare cont/i,
      })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("region", { name: /partenerii noștri/i })
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole("button", { name: "Vezi în acțiune" }).length
    ).toBeGreaterThan(0)

    // Switch back to English
    await user.click(screen.getByRole("button", { name: "Limbă" }))
    await user.click(screen.getByRole("menuitemradio", { name: "English" }))

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /know every account before you call/i,
      })
    ).toBeInTheDocument()
  })

  it("opens the contact modal when arriving from /login via Get in touch with us link", async () => {
    const user = userEvent.setup()
    const router = mount("/login")

    expect(
      await screen.findByText("Sign in to your team’s workspace.")
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole("link", { name: /get in touch with us/i })
    )

    const dialog = await screen.findByRole("dialog")
    expect(router.state.location.pathname).toBe("/")
    expect(
      within(dialog).getByRole("heading", { name: "Get in touch with us" })
    ).toBeInTheDocument()
  })

  it("opens the mobile navigation drawer and launches the contact modal", async () => {
    const user = userEvent.setup()
    mount("/")

    const openBtn = await screen.findByRole("button", { name: "Open menu" })
    await user.click(openBtn)

    expect(
      screen.getByRole("button", { name: "Close menu" })
    ).toBeInTheDocument()
    const drawer = screen
      .getByRole("button", { name: "Close menu" })
      .closest("header")!
    expect(
      within(drawer).getAllByRole("link", { name: "Product" }).length
    ).toBeGreaterThanOrEqual(2)
    expect(
      within(drawer).getAllByRole("link", { name: "How it works" }).length
    ).toBeGreaterThanOrEqual(2)
    expect(
      within(drawer).getAllByRole("link", { name: "Sign in" }).length
    ).toBeGreaterThanOrEqual(2)

    const drawerCtas = within(drawer).getAllByRole("button", {
      name: "Get in touch with us",
    })
    await user.click(drawerCtas[drawerCtas.length - 1])

    const dialog = await screen.findByRole("dialog")
    expect(dialog).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Open menu", hidden: true })
    ).toHaveAttribute("aria-expanded", "false")
  })
})
