import { screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { renderApp } from "@/app/test-utils"
import { G, SERVICE_IA_ID, uuid } from "@/testing/mocks/data/ids"

import { CompanyPage } from "@/features/company/company-page"

const DHL = uuid(G.company, 2)

describe("Company page", () => {
  it("shows one score strip for the selected service, no service tabs, and the actions in the bottom bar", async () => {
    renderApp([{ path: "companies/:companyId", element: <CompanyPage /> }], {
      initialEntries: [`/companies/${DHL}?service=${SERVICE_IA_ID}`],
    })
    await screen.findByRole("heading", { level: 1, name: "DHL Group" })
    expect(screen.queryByRole("tablist")).toBeNull()

    const strip = await screen.findByTestId("score-strip")
    expect(strip).toHaveTextContent(/— (Hot|Warm|Cold|Disqualified):/)
    expect(within(strip).getByText("Fit")).toBeInTheDocument()
    expect(within(strip).getByText("Signals")).toBeInTheDocument()
    expect(within(strip).getByText("Blockers")).toBeInTheDocument()
    expect(within(strip).getByText(/Also scored for/)).toBeInTheDocument()
    // Why them and why this score (backend ТЗ B3), right under the sentence.
    expect(within(strip).getByTestId("hook")).toHaveTextContent(
      /DHL Group .*Scored \d+/
    )
    // Watch is the one switch; there is no "Monitored" badge any more.
    expect(screen.queryByText(/Monitored/)).toBeNull()
    expect(screen.getByText(/^Checked /)).toBeInTheDocument()

    const bar = screen.getByRole("region", { name: "Actions" })
    expect(
      within(bar).getByRole("button", { name: "Re-analyze" })
    ).toBeEnabled()
    expect(
      within(bar).getByText("Draft outreach").closest("a")
    ).toHaveAttribute(
      "href",
      expect.stringContaining(`/companies/${DHL}/outreach`)
    )
    // The header keeps only the Watch bell; the other actions are not duplicated there.
    expect(screen.getAllByRole("button", { name: /re-analyze/i })).toHaveLength(
      1
    )
    expect(screen.getByRole("button", { name: /watch/i })).toBeInTheDocument()

    expect(
      screen.getByRole("heading", { name: "People to contact" })
    ).toBeInTheDocument()
    expect(screen.getByText(/^Sources \(\d+\)$/)).toBeInTheDocument()
  })

  it("keeps the What's happening topics collapsed until opened, then shows quotes with feedback buttons", async () => {
    const user = userEvent.setup()
    renderApp([{ path: "companies/:companyId", element: <CompanyPage /> }], {
      initialEntries: [`/companies/${DHL}?service=${SERVICE_IA_ID}`],
    })
    const card = (
      await screen.findByRole("heading", { name: "What's happening" })
    ).closest("[data-slot=card]") as HTMLElement
    const groups = within(card).getAllByRole("group")
    expect(groups.length).toBeGreaterThan(0)
    // jsdom keeps closed <details> content in the tree; the open flag is what a browser paints.
    expect(groups.every((group) => !(group as HTMLDetailsElement).open)).toBe(
      true
    )

    await user.click(groups[0].querySelector("summary") as HTMLElement)
    expect((groups[0] as HTMLDetailsElement).open).toBe(true)
    expect(
      within(groups[0]).getAllByRole("group", { name: "Rate this signal" })
        .length
    ).toBeGreaterThan(0)
  })

  it("opens the signals behind the Signals and Blockers numbers", async () => {
    const user = userEvent.setup()
    renderApp([{ path: "companies/:companyId", element: <CompanyPage /> }], {
      initialEntries: [`/companies/${DHL}?service=${SERVICE_IA_ID}`],
    })
    const strip = await screen.findByTestId("score-strip")
    const signals = within(strip).getByRole("button", { name: /^Signals/ })
    const blockers = within(strip).getByRole("button", { name: /^Blockers/ })
    expect(within(strip).queryByRole("button", { name: /^Fit/ })).toBeNull()
    expect(signals).toHaveAttribute("aria-expanded", "false")

    await user.click(signals)
    expect(signals).toHaveAttribute("aria-expanded", "true")
    const positive = within(strip).getByTestId("score-evidence-positive")
    expect(
      within(positive).getAllByRole("group", { name: "Rate this signal" })
        .length
    ).toBeGreaterThan(0)

    await user.click(blockers)
    expect(within(strip).queryByTestId("score-evidence-positive")).toBeNull()
    expect(
      within(strip).getByTestId("score-evidence-negative")
    ).toBeInTheDocument()
  })
})

describe("Company page analysis", () => {
  it("shows a progress card with the pipeline steps while the lead is analyzed", async () => {
    const user = userEvent.setup()
    renderApp([{ path: "companies/:companyId", element: <CompanyPage /> }], {
      initialEntries: [`/companies/${DHL}?service=${SERVICE_IA_ID}`],
    })
    const bar = await screen.findByRole("region", { name: "Actions" })
    expect(screen.queryByTestId("analysis-progress")).toBeNull()

    await user.click(within(bar).getByRole("button", { name: "Re-analyze" }))
    const progress = await screen.findByTestId("analysis-progress")
    expect(progress).toHaveTextContent("Analyzing this lead")
    expect(within(progress).getByRole("progressbar")).toBeInTheDocument()
    expect(within(progress).getAllByRole("listitem")).toHaveLength(7)
  })
})
