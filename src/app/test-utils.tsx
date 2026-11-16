/* eslint-disable react-refresh/only-export-components -- test helper, not a route module */
/** Test helper: the app's providers around a memory router, signed in as a mock user. */
import { render } from "@testing-library/react"
import { useEffect, type ReactNode } from "react"
import {
  createMemoryRouter,
  Outlet,
  RouterProvider,
  useLocation,
  type RouteObject,
} from "react-router"

import { Providers } from "@/app/providers"
import { USER_SALES_ID } from "@/testing/mocks/data/ids"
import { signIn } from "@/testing/mocks/db"

/** Where the router is, for assertions: `data-location="/leads?run=…"` on a probe element. */
function LocationProbe({ children }: { children: ReactNode }) {
  const location = useLocation()
  useEffect(() => {
    document.body.dataset.location = location.pathname + location.search
  }, [location])
  return children
}

export function currentLocation() {
  return document.body.dataset.location ?? ""
}

export function renderApp(
  routes: RouteObject[],
  { initialEntries = ["/"], userId = USER_SALES_ID } = {}
) {
  signIn(userId)
  const router = createMemoryRouter(
    [
      {
        element: (
          <LocationProbe>
            <Outlet />
          </LocationProbe>
        ),
        children: routes,
      },
    ],
    { initialEntries }
  )
  return {
    router,
    ...render(<RouterProvider router={router} />, { wrapper: Providers }),
  }
}
