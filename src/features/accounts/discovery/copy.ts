/** "1 company", "3 companies". */
function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`
}

export const copy = {
  title: "Find new companies",
  subtitle:
    "Search public registries for companies that look like your ideal customer and are not in your list yet",

  panel: {
    title: "Who is your ideal customer?",
    service: "You are selling",
    prefilled:
      "Pre-filled from your ideal customer profile. Changes apply to this search only.",
    forService: (service: string) => `Searching for ${service}.`,
    countries: "Countries",
    industries: "Industries",
    employees: "Employees, at least",
    employeesPlaceholder: "No minimum",
    employeesMax: "Employees, at most",
    employeesMaxPlaceholder: "No maximum",
    sources: "Sources",
    // parser.discover queries Wikidata only; GLEIF and Crunchbase enrich companies later, during analysis.
    sourcesText:
      "Wikidata, the public company registry. All public, no LinkedIn.",
    search: "Find companies",
    searching: "Searching…",
    incomplete: "Pick at least one country and one industry.",
    noIcp: "This service has no ICP yet.",
    setUpIcp: "Set up the ICP",
    askAdmin: "Ask an admin to set it up.",
  },

  picker: {
    countries: {
      search: "Search countries",
      empty: "No country found.",
      pick: "Pick countries",
      edit: "Edit countries",
    },
    industries: {
      search: "Search industries",
      empty: "No industry found.",
      pick: "Pick industries",
      edit: "Edit industries",
    },
    more: (count: number) => `+ ${count} more`,
    moreFromIcp: (count: number) => `+ ${count} more from ICP`,
    reset: "Reset to ICP",
    clear: "Clear all",
  },

  results: {
    intro: {
      title: "Find companies that look like your best customers",
      body: "The search reads public registries and can take up to a minute.",
      steps: [
        "Check who you are looking for on the left: countries, industries and size come from your ideal customer profile.",
        "Press Find companies. You get a list of companies that are not in your list yet, best match first.",
        "Tick the ones you want and press Add and analyze. We read their news, job ads and reports, and they appear in Leads with the reasons to call.",
      ],
    },
    searching: "Searching public registries…",
    candidates: (total: number) => plural(total, "candidate"),
    sorted: (tracked: number) =>
      tracked > 0
        ? `sorted by ICP fit, then size · ${tracked} already in your companies`
        : "sorted by ICP fit, then size",
    empty: {
      title: "No companies found",
      body: "Widen the countries or industries, or lower the employee minimum.",
    },
    columns: {
      company: "Company",
      country: "Country",
      industry: "Industry",
      employees: "Employees",
      fit: "ICP fit",
      why: "Why it fits",
    },
    selectAll: "Select all companies that are not in your list yet",
    inList: "In list",
    alreadyTracked: "Already in your companies",
    tryAgain: "Try again",
  },

  errors: {
    timeout:
      "The registry search took longer than 60 s. Narrow the countries or industries and try again.",
    unavailable:
      "The company registry is unavailable right now. Try again in a minute.",
    incomplete: "Pick at least one country and one industry.",
  },

  selection: {
    selected: "selected",
    note: (services: string) =>
      `They are added to your companies and analysed for ${services}; their leads appear in Leads.`,
    add: "Add and analyze",
    adding: (done: number, total: number) => `Adding ${done}/${total}…`,
    added: (count: number) =>
      `Added ${plural(count, "company", "companies")} · analysis started`,
    failed: (names: string[]) =>
      `Could not add ${plural(names.length, "company", "companies")}: ${names.join(", ")}`,
  },

  noService: {
    title: "No active service",
    body: "Discovery searches by a service's ICP. Activate a service in Settings first.",
  },
}

/** "both services" with two active services, the service name with one, "all active services" otherwise. */
export function analysedFor(serviceNames: string[]) {
  if (serviceNames.length === 1) return serviceNames[0]
  if (serviceNames.length === 2) return "both services"
  return "all active services"
}
