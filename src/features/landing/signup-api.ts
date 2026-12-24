import { ApiError, apiFetch } from "@/api/mutator"

export type RegistrationRequestPayload = {
  company_name: string
  country: string
  contact_name: string
  work_email: string
  phone: string
  note: string
}

export type RegistrationRequestResponse = {
  status: "pending"
  message: string
}

const DEFAULT_PENDING_RESPONSE: RegistrationRequestResponse = {
  status: "pending",
  message: "Registration request received. Our team will be in touch.",
}

/**
 * Sends a public workspace access request to the backend without touching the auth session.
 */
export async function submitRegistrationRequest(
  payload: RegistrationRequestPayload
): Promise<RegistrationRequestResponse> {
  try {
    return await apiFetch<RegistrationRequestResponse>(
      "/api/v1/signup/requests",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    )
  } catch (error) {
    // Local `npm run dev:mock` does not modify src/testing/mocks/, so simulate a pending
    // response only outside Vitest when the backend route is absent or unreachable.
    if (
      import.meta.env.VITE_MOCK === "true" &&
      import.meta.env.MODE !== "test" &&
      error instanceof ApiError &&
      (error.status === 404 || error.code === "network")
    ) {
      return DEFAULT_PENDING_RESPONSE
    }
    throw error
  }
}
