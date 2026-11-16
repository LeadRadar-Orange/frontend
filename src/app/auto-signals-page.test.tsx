import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { renderApp } from "@/app/test-utils"
import { SERVICE_IA_ID, USER_SALES_ID } from "@/testing/mocks/data/ids"
import { db } from "@/testing/mocks/db"

import { AutoSignalsPage } from "@/features/alerts/auto-signals-page"

const route = [{ path: "auto-signals", element: <AutoSignalsPage /> }]

/** The newest signal notification of the demo salesperson (the list is newest first). */
function newestSignal() {
  return db.notifications
    .filter((n) => n.user_id === USER_SALES_ID && n.kind === "signal")
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
}

describe("Auto signals inbox", () => {
  it("opens a signal in place: the quote, its source, why it matters and the vote", async () => {
    const user = userEvent.setup()
    const sent = newestSignal()
    renderApp(route, {
      initialEntries: [`/auto-signals?service=${SERVICE_IA_ID}`],
    })
    const toggle = await screen.findByRole("button", {
      name: new RegExp(
        sent.title.slice(0, 30).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      ),
    })
    expect(toggle).toHaveAttribute("aria-expanded", "false")

    await user.click(toggle)
    expect(toggle).toHaveAttribute("aria-expanded", "true")
    const item = toggle.closest("li") as HTMLElement
    expect(
      within(item).getByText(`“${sent.signal!.quote}”`)
    ).toBeInTheDocument()
    expect(within(item).getByText(/Why it matters/)).toBeInTheDocument()
    // The lead is still one click away.
    expect(
      within(item).getByRole("link", { name: /Open lead/ })
    ).toHaveAttribute(
      "href",
      expect.stringContaining(`/companies/${sent.company_id}`)
    )

    const vote = within(item).getByRole("group", { name: "Rate this signal" })
    await user.click(within(vote).getByRole("button", { name: /Correct/ }))
    await waitFor(() =>
      expect(
        db.feedback.some(
          (f) => f.target_id === sent.signal!.id && f.verdict === "correct"
        )
      ).toBe(true)
    )
    // Opening it read it.
    await waitFor(() =>
      expect(
        db.notifications.find((n) => n.id === sent.id)?.read_at
      ).not.toBeNull()
    )
  })

  it("opens the item the bell points at (?open=<id>) and marks it read", async () => {
    const sent = newestSignal()
    sent.read_at = null
    renderApp(route, {
      initialEntries: [`/auto-signals?open=${sent.id}`],
    })
    const toggle = await screen.findByRole("button", { expanded: true })
    expect(toggle.closest("li")).toHaveTextContent(sent.signal!.quote)
    await waitFor(() =>
      expect(
        db.notifications.find((n) => n.id === sent.id)?.read_at
      ).not.toBeNull()
    )
  })

  it("marks a company the news brought in", async () => {
    renderApp(route, { initialEntries: ["/auto-signals"] })
    expect(await screen.findByText("New company")).toBeInTheDocument()
  })
})
