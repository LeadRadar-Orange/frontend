import { Navigate, useLocation, useParams } from "react-router"

import type { MovedRoute } from "@/app/moved-routes"

/** Renders an old address as a redirect to its replacement (see `movedRoutes`). */

export function Moved({ route }: { route: MovedRoute }) {
  const { search } = useLocation()
  const params = useParams()
  const query = new URLSearchParams(search)
  for (const [key, value] of Object.entries(route.add ?? {}))
    query.set(
      key,
      value.startsWith(":") ? (params[value.slice(1)] ?? "") : value
    )
  const text = query.toString()
  return (
    <Navigate
      to={{ pathname: route.to, search: text ? `?${text}` : "" }}
      replace
    />
  )
}
