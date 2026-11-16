import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
import type { ReactNode } from "react"
import { toast } from "sonner"
import { describe, expect, it, vi } from "vitest"

import { TooltipProvider } from "@/components/ui/tooltip"
// eslint-disable-next-line no-restricted-imports
import { server } from "@/testing/server"

import { HubspotButton } from "./hubspot-button"

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}))

const COMPANY = "22222222-2222-4222-8222-222222222222"
const SERVICE = "33333333-3333-4333-8333-333333333333"

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return (
    <QueryClientProvider client={client}>
      <TooltipProvider>{children}</TooltipProvider>
    </QueryClientProvider>
  )
}

function hubspot(enabled: boolean, push?: () => Response) {
  const bodies: unknown[] = []
  server.use(
    http.get("*/api/v1/integrations/hubspot", () =>
      HttpResponse.json({ enabled })
    ),
    http.post("*/api/v1/leads/:id/push/hubspot", async ({ request }) => {
      bodies.push(await request.json())
      return (
        push?.() ??
        HttpResponse.json({
          hubspot_company_id: "449051202746",
          created: true,
          note_id: "522170431702",
          record_url:
            "https://app-eu1.hubspot.com/contacts/1/record/0-2/449051202746",
          synced_at: "2026-09-26T13:45:43Z",
        })
      )
    })
  )
  return bodies
}

const error = (status: number, message: string) =>
  HttpResponse.json({ error: { code: "x", message, details: {} } }, { status })

describe("HubspotButton", () => {
  it("is hidden while the integration is off", async () => {
    hubspot(false)
    const { container } = render(
      <HubspotButton
        companyId={COMPANY}
        companyName="DHL Group"
        serviceId={SERVICE}
        scored
        syncedAt={null}
      />,
      { wrapper }
    )
    await waitFor(() => expect(container).toBeEmptyDOMElement())
  })

  it("sends the lead with the service the user is looking at", async () => {
    const bodies = hubspot(true)
    render(
      <HubspotButton
        companyId={COMPANY}
        companyName="DHL Group"
        serviceId={SERVICE}
        scored
        syncedAt={null}
      />,
      { wrapper }
    )
    await userEvent.click(
      await screen.findByRole("button", { name: /send to hubspot/i })
    )
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Company created in HubSpot",
        expect.anything()
      )
    )
    expect(bodies).toEqual([{ service_id: SERVICE }])
  })

  it("says so when the push also started watching the company (backend ТЗ B4)", async () => {
    hubspot(true, () =>
      HttpResponse.json({
        hubspot_company_id: "449051202746",
        created: true,
        note_id: "522170431702",
        record_url: null,
        synced_at: "2026-09-26T13:45:43Z",
        auto_watched: true,
      })
    )
    render(
      <HubspotButton
        companyId={COMPANY}
        companyName="DHL Group"
        serviceId={SERVICE}
        scored
        syncedAt={null}
      />,
      { wrapper }
    )
    await userEvent.click(
      await screen.findByRole("button", { name: /send to hubspot/i })
    )
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        "Now watching DHL Group",
        expect.objectContaining({
          action: expect.objectContaining({ label: "Undo" }),
        })
      )
    )
  })

  it("shows when the company was last synced and offers an update", async () => {
    hubspot(true)
    render(
      <HubspotButton
        companyId={COMPANY}
        companyName="DHL Group"
        serviceId={SERVICE}
        scored
        syncedAt="2026-09-26T13:45:00Z"
      />,
      { wrapper }
    )
    expect(
      await screen.findByRole("button", { name: /update in hubspot/i })
    ).toBeEnabled()
    expect(
      screen.getByText(/^In HubSpot · 26 Sep, \d\d:45$/)
    ).toBeInTheDocument()
  })

  it("is disabled until the company is analyzed", async () => {
    hubspot(true)
    render(
      <HubspotButton
        companyId={COMPANY}
        companyName="DHL Group"
        serviceId={SERVICE}
        scored={false}
        syncedAt={null}
      />,
      { wrapper }
    )
    expect(
      await screen.findByRole("button", { name: /send to hubspot/i })
    ).toBeDisabled()
  })

  it.each([
    [409, "The lead has no score yet", "Analyze the company first"],
    [
      503,
      "HubSpot rate limit, retry later",
      "HubSpot is unavailable, try again later",
    ],
    [
      502,
      "HubSpot rejected the token",
      "HubSpot error: HubSpot rejected the token",
    ],
  ])("explains a %i", async (status, message, shown) => {
    hubspot(true, () => error(status, message))
    render(
      <HubspotButton
        companyId={COMPANY}
        companyName="DHL Group"
        serviceId={SERVICE}
        scored
        syncedAt={null}
      />,
      { wrapper }
    )
    await userEvent.click(
      await screen.findByRole("button", { name: /send to hubspot/i })
    )
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(shown))
  })
})
