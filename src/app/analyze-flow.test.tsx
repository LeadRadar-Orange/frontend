import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it } from "vitest"

import { AccountsPage } from "@/features/accounts/accounts-page"
import { ProspectsPage } from "@/features/prospects/prospects-page"
import { SERVICE_IA_ID } from "@/testing/mocks/data/ids"
import { setSimulationSpeed } from "@/testing/mocks/settings"
import { currentLocation, renderApp } from "@/app/test-utils"

// A tracked company the seed never analyzed, so its Leads row can only come from the run.
const NEVER_ANALYZED = "Tallinn Port Services AS"

afterEach(() => setSimulationSpeed(1))

describe("Companies → Analyze selected → Leads", () => {
  it("starts a run for the selected service and lands on Leads with the running rows first", async () => {
    const user = userEvent.setup()
    renderApp(
      [
        { path: "companies", element: <AccountsPage /> },
        { path: "leads", element: <ProspectsPage /> },
      ],
      { initialEntries: [`/companies?service=${SERVICE_IA_ID}`] }
    )

    await user.click(
      await screen.findByRole("checkbox", { name: `Select ${NEVER_ANALYZED}` })
    )
    const analyze = screen.getByRole("button", {
      name: /analyze selected \(1\)/i,
    })
    expect(analyze).toBeEnabled()
    await user.click(analyze)

    await waitFor(() =>
      expect(currentLocation()).toMatch(/^\/leads\?.*\brun=[0-9a-f-]{36}\b/)
    )
    expect(currentLocation()).toContain(`service=${SERVICE_IA_ID}`)

    // The run's row shows "Analyzing…" instead of a priority, ahead of every scored row.
    const table = await screen.findByRole("table")
    const analyzing = await within(table).findAllByRole("status")
    expect(analyzing[0]).toHaveTextContent(/analyzing…|waiting…/i)
    const rows = within(table).getAllByRole("row").slice(1)
    expect(rows[0]).toHaveTextContent(NEVER_ANALYZED)

    // Let the simulated worker finish quickly: the row gets a priority and the spinner goes away.
    setSimulationSpeed(50)
    await waitFor(
      () => expect(within(table).queryAllByRole("status")).toHaveLength(0),
      { timeout: 10_000 }
    )
    const done = within(table).getByRole("link", { name: NEVER_ANALYZED })
    expect(done.closest("tr")).toHaveTextContent(/Hot|Warm|Cold|Disqualified/)
  }, 20_000)
})
