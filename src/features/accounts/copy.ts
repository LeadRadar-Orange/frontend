import type { CompanyOriginExtra } from "@/api/extra"
import type { ImportCompaniesCsvMapping } from "@/api/generated/model"
import { formatNumber } from "@/lib/format"

/** "1 company", "58 companies". */
function plural(count: number, one: string, many = `${one}s`) {
  return `${formatNumber(count)} ${count === 1 ? one : many}`
}

export const MAX_RUN_COMPANIES = 500
/** A lead analyzed longer ago than this is "Stale · re-analyze". */
export const STALE_DAYS = 7

export const copy = {
  title: "Companies",
  close: "Close",
  subtitle: (total: number) => plural(total, "company", "companies"),
  intro:
    "Everyone you might sell to. Tick companies and press Analyze: we read their news and jobs and rank them in Leads.",
  addCompany: "Add company",
  importCsv: "Import CSV",
  discover: "Find new companies",

  searchPlaceholder: "Search name or domain",
  searchLabel: "Search companies",
  filters: "Filters",
  filtersOpen: "Open filters",
  filtersTitle: "Narrow the list",
  filtersSubtitle:
    "Everything applies at once. Active filters show as chips under the search box.",
  leadStatus: "Lead status",
  leadStatusHint:
    "Whether we have analyzed the company for the selected service, and how recently",
  analyzedWithin: "Analyzed within",
  market: "Market",
  industry: "Industry",
  origin: "How it was added",
  any: "Any",
  clearFilters: "Clear filters",
  done: "Done",
  selected: (count: number) => `${formatNumber(count)} selected`,
  selectAllOnPage: "Select all on page",
  clearSelection: "Clear selection",
  analyzeSelected: (count: number) =>
    `Analyze selected (${formatNumber(count)})`,
  analyzeNote:
    "We read the news, job ads, reports and website of each ticked company and rank it in Leads for the selected service. Takes a minute or two per company; you can keep working.",
  analyzeNoteEmpty: "Tick one or more companies to analyze them.",
  runLimit: "Up to 500 companies per analysis",
  analysisStarted: (count: number) =>
    `Analysis started for ${plural(count, "company", "companies")}`,
  find: {
    title: "Find new companies",
    description:
      "Search public registries for companies that look like your ideal customer and are not in your list yet. Tick the ones you want and press Add and analyze.",
  },

  columns: {
    select: "Select all companies on this page",
    company: "Company",
    country: "Country",
    industry: "Industry",
    employees: "Employees",
    origin: "Origin",
    sources: "Sources found",
    lastAnalysed: "Last analyzed",
    leadStatus: "Lead status",
    watch: "Watch",
    actions: "Actions",
  },
  leadStatusHelp:
    "Hot, Warm or Cold once analyzed for the selected service. Stale means the analysis is older than a week: re-analyze to be sure.",
  notALead: "Not a lead yet",
  notALeadTip:
    "Not analyzed for the selected service yet. Tick it and press Analyze.",
  stale: "Stale · re-analyze",
  staleTip: (days: number) =>
    `Analyzed more than ${days} days ago. Re-analyze to see what happened since.`,
  analyzing: "Analyzing…",
  sourcesHelp:
    "Documents collected for this company: news, site pages, job ads and reports. The bar is full at 100.",
  never: "Never",
  rechecksPaused: "Re-checks paused",
  rechecksPausedTip:
    "An admin paused the automatic re-checks of this company. Watching it switches them back on.",
  selectRow: (name: string) => `Select ${name}`,
  rowActions: (name: string) => `Actions for ${name}`,

  empty: {
    title: "No companies yet",
    body: "Import a CSV, add a company or find new companies that match your ideal customer.",
    noMatch: (q: string) => `No companies match “${q}”.`,
    clearSearch: "Clear search",
    noFilterMatch: "No companies match these filters.",
    clearFilter: "Show all companies",
  },
  loadError: "Could not load companies.",
  pagination: "Pagination",
  range: (from: number, to: number, total: number) =>
    `${formatNumber(from)}–${formatNumber(to)} of ${formatNumber(total)}`,
  previous: "Previous",
  next: "Next",

  actions: {
    open: "Open company",
    // Admins only: the re-checks cost crawling; watching a company switches them back on.
    pauseRechecks: "Pause re-checks",
    resumeRechecks: "Resume re-checks",
    paused: (name: string) => `Re-checks of ${name} paused`,
    resumed: (name: string) => `Re-checks of ${name} resumed`,
    delete: "Delete…",
    deleteTitle: (name: string) => `Delete ${name}?`,
    deleteBody:
      "Its documents, signals and scores are deleted too. This cannot be undone.",
    cancel: "Cancel",
    confirmDelete: "Delete",
    deleting: "Deleting…",
    deleted: (name: string) => `${name} deleted`,
  },

  add: {
    title: "Add company",
    name: "Company name",
    domain: "Website or domain",
    domainPlaceholder: "dhl.com",
    country: "Country",
    industry: "Industry",
    employees: "Employees",
    notSet: "Not set",
    analyze: "Analyze it right away",
    cancel: "Cancel",
    submit: "Add company",
    submitting: "Adding…",
    nameRequired: "Enter the company name.",
    domainRequired: "Enter the website or domain.",
    invalidDomain: "Enter a website such as dhl.com.",
    duplicateDomain: "This company is already in your list.",
    wholeNumber: "Enter a whole number.",
    added: (name: string) => `${name} added`,
    addedAndStarted: (name: string) => `${name} added · analysis started`,
    viewRun: "View leads",
  },

  import: {
    title: "Import companies from CSV",
    format: "File format",
    dropHere: "Drop a CSV file here or",
    chooseFile: "choose a file",
    fileHelp: "UTF-8, up to 5 MB and 5,000 rows.",
    fileMeta: (rows: number, kb: number) =>
      `${plural(rows, "row")} · ${formatNumber(kb)} KB`,
    replaceFile: "Replace file",
    matched: "Columns matched automatically",
    custom: "Match columns",
    notImported: "Not imported",
    missingColumn: (field: "Name" | "Domain") =>
      `No column for ${field} — pick another format or use Custom columns.`,
    analyze:
      "Analyze the new companies right away; you can follow them in Leads",
    cancel: "Cancel",
    submit: (rows: number) => `Import ${plural(rows, "row")}`,
    submitNoFile: "Import",
    importing: "Importing…",
    tooLarge: "The file is larger than 5 MB.",
    emptyFile: "The file is empty.",
    noRows: "The file has a header but no data rows.",
    tooManyRows: "The file has more than 5,000 rows.",
    notUtf8:
      "The file is not UTF-8 encoded. Save it as “CSV UTF-8” and try again.",
    unreadable: "The file could not be read.",

    stats: {
      created: "new",
      updated: "updated · empty fields filled",
      skipped: "skipped · duplicate or no new data",
      errors: "errors",
    },
    warnings: (count: number) => plural(count, "warning"),
    downloadErrors: (count: number) =>
      `Download the ${plural(count, "row")} with errors`,
    done: "Done",
    openRun: "View leads",
    analyzeNew: (count: number) =>
      `Analyze ${plural(count, "new company", "new companies")}`,
    starting: "Starting…",
    imported: (created: number, updated: number) =>
      `Imported: ${formatNumber(created)} new, ${formatNumber(updated)} updated`,
    partialRun: (created: number) =>
      `Started analysis for 500 of ${formatNumber(created)} new companies`,
  },
}

export const originLabels: Record<CompanyOriginExtra, string> = {
  discovery: "Discovery",
  csv: "CSV",
  manual: "Manual",
  news: "News",
}

export const formatLabels: Record<ImportCompaniesCsvMapping, string> = {
  default: "LeadRadar template",
  crunchbase: "Crunchbase export",
  custom: "Custom columns",
}

/** The "Lead status" filter: the API's tri-state plus "never analyzed". */
export const leadStatusOptions = {
  lead: "Is a lead",
  not_lead: "Not a lead yet",
  stale: "Stale, needs re-analysis",
  never: "Never analyzed",
} as const

export type LeadStatusFilter = keyof typeof leadStatusOptions

export const withinOptions = {
  today: "Today",
  week: "This week",
  month: "This month",
} as const

export type Within = keyof typeof withinOptions
