/**
 * Old addresses open their replacement and keep the query string, so bookmarks and links in old e-mails
 * still work. `add` sets extra parameters; a `:param` value is copied from the matched path.
 */
export type MovedRoute = {
  from: string
  to: string
  add?: Record<string, string>
}

export const movedRoutes: MovedRoute[] = [
  { from: "/home", to: "/" },
  { from: "/prospects", to: "/leads" },
  { from: "/leads/new", to: "/leads", add: { filters: "1" } },
  { from: "/accounts", to: "/companies" },
  { from: "/accounts/discover", to: "/companies", add: { find: "1" } },
  { from: "/companies/discover", to: "/companies", add: { find: "1" } },
  { from: "/today", to: "/dashboard" },
  { from: "/activity", to: "/dashboard" },
  { from: "/runs", to: "/dashboard" },
  { from: "/runs/:runId", to: "/leads", add: { run: ":runId" } },
  { from: "/alerts", to: "/auto-signals" },
]

/** Where an old address goes: pathname and search of the new one, or null when it is not an old address. */
export function redirectTarget(
  pathname: string,
  search = ""
): { pathname: string; search: string } | null {
  const segments = pathname.replace(/\/+$/, "").split("/")
  for (const route of movedRoutes) {
    const pattern = route.from.split("/")
    if (pattern.length !== segments.length) continue
    const params: Record<string, string> = {}
    const matches = pattern.every((part, index) => {
      if (part.startsWith(":")) {
        params[part.slice(1)] = segments[index]
        return segments[index] !== ""
      }
      return part === segments[index]
    })
    if (!matches) continue
    const query = new URLSearchParams(search)
    for (const [key, value] of Object.entries(route.add ?? {}))
      query.set(key, value.startsWith(":") ? params[value.slice(1)] : value)
    const text = query.toString()
    return { pathname: route.to, search: text ? `?${text}` : "" }
  }
  return null
}
