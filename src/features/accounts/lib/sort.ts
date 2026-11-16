/** GET /companies `sort`. Omitted means newest first (when the company was added). */
const companySortOptions = [
  "name:asc",
  "name:desc",
  "priority:asc",
  "priority:desc",
  "employees:asc",
  "employees:desc",
  "last_analyzed_at:asc",
  "last_analyzed_at:desc",
] as const

export type CompanySort = (typeof companySortOptions)[number]
export type CompanySortField =
  "name" | "priority" | "employees" | "last_analyzed_at"
export type CompanySortDirection = "asc" | "desc"

/** First click on a column. The next click flips it; one more returns to newest-added. */
const firstDirection: Record<CompanySortField, CompanySortDirection> = {
  name: "asc",
  priority: "desc",
  employees: "desc",
  last_analyzed_at: "desc",
}

export function isLeadStatusSort(
  sort: CompanySort | null
): sort is "priority:asc" | "priority:desc" {
  return sort === "priority:asc" || sort === "priority:desc"
}

/** The companies API only orders name, employees and last analyzed, so lead status is ordered here. */
export function orderByLeadStatus<
  T extends { current_priority: number | null },
>(companies: readonly T[], direction: CompanySortDirection): T[] {
  const sign = direction === "asc" ? 1 : -1
  return [...companies].sort((a, b) => {
    const left = a.current_priority ?? Number.NEGATIVE_INFINITY
    const right = b.current_priority ?? Number.NEGATIVE_INFINITY
    return (left < right ? -1 : left > right ? 1 : 0) * sign
  })
}

export function readCompanySort(value: string | null): CompanySort | null {
  return companySortOptions.find((item) => item === value) ?? null
}

export function splitCompanySort(sort: CompanySort) {
  const [field, direction] = sort.split(":") as [
    CompanySortField,
    CompanySortDirection,
  ]
  return { field, direction }
}

/** Click a title: its natural order, then the opposite, then the default (newest added). */
export function nextCompanySort(
  current: CompanySort | null,
  field: CompanySortField
): CompanySort | null {
  if (!current || splitCompanySort(current).field !== field) {
    return `${field}:${firstDirection[field]}`
  }
  const opposite: CompanySortDirection =
    splitCompanySort(current).direction === "asc" ? "desc" : "asc"
  if (opposite === firstDirection[field]) return null
  return `${field}:${opposite}`
}
