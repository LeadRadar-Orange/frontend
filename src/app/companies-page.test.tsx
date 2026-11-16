import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { currentLocation, renderApp } from "@/app/test-utils"
import {
  SERVICE_IA_ID,
  USER_ADMIN_ID,
  USER_SALES_ID,
} from "@/testing/mocks/data/ids"
import { db } from "@/testing/mocks/db"
import { watchedCompanyIds } from "@/testing/mocks/engine/alerts"
import { currentScore } from "@/testing/mocks/engine/scoring"
import { orderByLeadStatus } from "@/features/accounts/lib/sort"

import { AccountsPage } from "@/features/accounts/accounts-page"

const route = [{ path: "companies", element: <AccountsPage /> }]

describe("Companies: Watch instead of Monitoring (backend ТЗ B1)", () => {
  it("has no Monitoring filter, and watching from a row switches the re-checks on", async () => {
    const user = userEvent.setup()
    const paused = db.companies.find((c) => !c.is_tracked)!
    renderApp(route, {
      initialEntries: [`/companies?service=${SERVICE_IA_ID}&tracked=no`],
    })
    const row = (
      await screen.findByRole("link", { name: paused.name })
    ).closest("[role=row]") as HTMLElement

    await user.click(screen.getByRole("button", { name: "Open filters" }))
    expect(screen.queryByText("Monitoring")).toBeNull()
    expect(within(row).queryByText(/monitor|re-checks paused/i)).toBeNull()

    await user.click(
      within(row).getByRole("button", { name: `Watch ${paused.name}` })
    )
    await waitFor(() => expect(paused.is_tracked).toBe(true))
    expect(watchedCompanyIds(db, USER_SALES_ID).has(paused.id)).toBe(true)
  })

  it("shows admins that a company's re-checks are paused", async () => {
    const paused = db.companies.find((c) => !c.is_tracked)!
    renderApp(route, {
      initialEntries: [`/companies?service=${SERVICE_IA_ID}`],
      userId: USER_ADMIN_ID,
    })
    const row = (
      await screen.findByRole("link", { name: paused.name })
    ).closest("[role=row]") as HTMLElement
    expect(within(row).getByText("Re-checks paused")).toBeInTheDocument()
  })
})

describe("Companies table sort", () => {
  const names = () => {
    const table = screen.getByRole("table", { name: "Companies" })
    return within(table)
      .getAllByRole("link")
      .map((link) => link.textContent)
  }

  it("keeps newest-added order until a column title is sorted", async () => {
    const user = userEvent.setup()
    renderApp(route, {
      initialEntries: [`/companies?service=${SERVICE_IA_ID}`],
    })

    await waitFor(() => expect(names()[0]).toBe("Bosphorus Logistics A.Ş."))
    expect(currentLocation()).not.toContain("sort=")

    const company = () =>
      within(screen.getByRole("table", { name: "Companies" })).getByRole(
        "button",
        { name: "Company" }
      )

    await user.click(company())
    await waitFor(() => expect(names()[0]).toBe("Aegis Secure GmbH"))
    expect(currentLocation()).toContain("sort=name%3Aasc")
    expect(
      screen.getByRole("columnheader", { name: "Company" })
    ).toHaveAttribute("aria-sort", "ascending")

    await user.click(company())
    await waitFor(() => expect(names()[0]).toBe("Vistula Bank S.A."))
    expect(
      screen.getByRole("columnheader", { name: "Company" })
    ).toHaveAttribute("aria-sort", "descending")

    await user.click(company())
    await waitFor(() => expect(names()[0]).toBe("Bosphorus Logistics A.Ş."))
    expect(currentLocation()).not.toContain("sort=")

    await user.click(
      within(screen.getByRole("table", { name: "Companies" })).getByRole(
        "button",
        { name: "Employees" }
      )
    )
    await waitFor(() => expect(names()[0]).toBe("DHL Group"))
    expect(currentLocation()).toContain("sort=employees%3Adesc")
  })

  it("sorts lead status by priority, highest first", async () => {
    const user = userEvent.setup()
    renderApp(route, {
      initialEntries: [`/companies?service=${SERVICE_IA_ID}`],
    })
    const listed = [...db.companies]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((company) => ({
        name: company.name,
        current_priority:
          currentScore(db, company.id, SERVICE_IA_ID)?.priority ?? null,
      }))
    const highest = orderByLeadStatus(listed, "desc")[0]
    const lowest = orderByLeadStatus(listed, "asc")[0]

    await screen.findByRole("link", { name: highest.name })
    await user.click(screen.getByRole("button", { name: /^Lead status$/ }))
    await waitFor(() => expect(names()[0]).toBe(highest.name))
    expect(currentLocation()).toContain("sort=priority%3Adesc")
    expect(
      screen.getByRole("columnheader", { name: /^Lead status/ })
    ).toHaveAttribute("aria-sort", "descending")

    await user.click(screen.getByRole("button", { name: /^Lead status$/ }))
    await waitFor(() => expect(names()[0]).toBe(lowest.name))
    expect(
      screen.getByRole("columnheader", { name: /^Lead status/ })
    ).toHaveAttribute("aria-sort", "ascending")
  })
})
