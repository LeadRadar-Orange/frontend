import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { currentLocation, renderApp } from "@/app/test-utils"
import { formatNumber } from "@/lib/format"
import { SERVICE_IA_ID, USER_SALES_ID } from "@/testing/mocks/data/ids"
import { dashboard } from "@/testing/mocks/handlers/dashboard"

import { DashboardPage } from "@/features/dashboard/dashboard-page"

describe("Dashboard", () => {
  it("shows the period's numbers as tiles with a meaning, the recent analyses and the feed by type", async () => {
    const user = userEvent.setup()
    renderApp([{ path: "dashboard", element: <DashboardPage /> }], {
      initialEntries: [`/dashboard?service=${SERVICE_IA_ID}`],
    })
    const expected = dashboard(SERVICE_IA_ID, "week", USER_SALES_ID)

    expect(await screen.findByTestId("tile-analyzed")).toHaveTextContent(
      formatNumber(expected.companies_analyzed)
    )
    expect(screen.getByTestId("tile-newHot")).toHaveTextContent(
      formatNumber(expected.leads.new_hot)
    )
    expect(screen.getByTestId("tile-signals")).toHaveTextContent(
      formatNumber(expected.signals_found)
    )
    expect(screen.getByTestId("tile-notifications")).toHaveTextContent(
      formatNumber(expected.notifications_sent)
    )
    expect(screen.getByTestId("tile-hubspot")).toHaveTextContent(
      formatNumber(expected.hubspot_pushed)
    )
    expect(screen.getByTestId("tile-drafts")).toHaveTextContent(
      formatNumber(expected.outreach_drafts)
    )
    expect(screen.getByTestId("tile-ai")).toBeInTheDocument()
    expect(
      screen.getByText("Companies we read and ranked in this period")
    ).toBeInTheDocument()

    // Recent analyses: one row per run, each leading to its rows in Leads.
    const runs = screen
      .getByRole("heading", { name: "Recent analyses" })
      .closest("section") as HTMLElement
    const links = await within(runs).findAllByRole("link", {
      name: "View leads",
    })
    expect(links).toHaveLength(expected.recent_runs.length)
    expect(links[0]).toHaveAttribute(
      "href",
      expect.stringContaining(`/leads?run=${expected.recent_runs[0].id}`)
    )

    // The feed is an accordion: one closed panel per icon, and a click opens its rows.
    const feed = screen
      .getByRole("heading", { name: "What happened" })
      .closest("section") as HTMLElement
    const panels = await within(feed).findAllByRole("button")
    expect(panels.length).toBeGreaterThan(0)
    expect(within(feed).queryAllByRole("listitem")).toHaveLength(0)
    await user.click(panels[0])
    expect(await within(feed).findAllByRole("listitem")).not.toHaveLength(0)
  })

  it("switches the period through the URL", async () => {
    const user = userEvent.setup()
    renderApp([{ path: "dashboard", element: <DashboardPage /> }], {
      initialEntries: [`/dashboard?service=${SERVICE_IA_ID}`],
    })
    await user.click(await screen.findByRole("button", { name: "Today" }))
    await waitFor(() => expect(currentLocation()).toContain("period=today"))
    const expected = dashboard(SERVICE_IA_ID, "today", USER_SALES_ID)
    await waitFor(() =>
      expect(screen.getByTestId("tile-analyzed")).toHaveTextContent(
        formatNumber(expected.companies_analyzed)
      )
    )
  })
})
