/** Leads (the ranked list) and the Fit × Signals map. */
export const prospectsCopy = {
  title: "Leads",
  subtitle: (service: string) =>
    `Companies ranked for ${service}. Hot first: those are the ones to call.`,
  allTiers: "All",
  allTiersMeaning: "Every company we have analyzed for this service.",
  tierFilterLabel: "Filter by lead status",
  search: "Search company or domain",
  searchAria: "Search companies",
  filters: "Filters",
  filtersOpen: "Open filters",
  filtersTitle: "Narrow the list",
  filtersSubtitle:
    "Everything applies at once. Active filters show as chips under the search box.",
  market: "Market",
  industry: "Industry",
  signalsSection: "Search by found signals",
  signalsHint: "Only companies where we found any of these things happening",
  temperatureLabel: "How strong the signal must be",
  moreSection: "More",
  newThisWeek: "New signals this week",
  newThisWeekTip: "Companies with signals first found in the last 7 days",
  watchedOnly: "Companies I watch",
  watchedOnlyTip: "Only companies you get auto signals about",
  disqualifiedOnly: "Only ruled-out companies",
  disqualifiedOnlyTip:
    "Companies one of your rules ruled out (wrong size, competitor, in-house team). They are hidden otherwise.",
  minPriority: "Min priority",
  fromSection: "From analysis",
  fromHint: "Show only companies from a recent analysis",
  fromAny: "Any time",
  fromThisRun: "This analysis",
  fromLast: (count: number) =>
    count === 1 ? "Last analysis" : `Last ${count} analyses`,
  fromToday: "Today",
  fromWeek: "This week",
  clearFilters: "Clear filters",
  done: "Done",
  exportCsv: "Export CSV",
  colRank: "#",
  colCompany: "Company",
  colPriority: "Priority",
  colTrends: "What's happening",
  colWhy: "Hook",
  colWhyTip:
    "Why them, and why this score, in one or two sentences. Written by AI from the evidence we found.",
  colSignals: "Signals",
  colWatch: "Watch",
  noSignals: "No signals yet",
  analyzing: "Analyzing…",
  analyzingQueued: "Waiting…",
  analyzingStep: (step: number, total: number, stage: string) =>
    `Step ${step}/${total} · ${stage}`,
  analyzingHint:
    "We are reading this company's news, jobs and website right now.",
  perPage: "50 per page",
  previous: "Previous",
  next: "Next",
  noLeadsTitle: "No leads yet",
  noLeadsBody:
    "Add companies and analyze them: each one gets a priority and a Hot, Warm or Cold status.",
  addAccounts: "Go to Companies",
  noMatches: "No leads match these filters.",
  showing: (shown: number, total: number) =>
    shown === total
      ? `${total} ${total === 1 ? "lead" : "leads"}`
      : `${shown} of ${total} leads`,
  why: "Why you see these leads:",
  allLeads: "all leads of this service, best first",
  autoSignal: "Get auto signals for this search",
  autoSignalTip:
    "We check these companies several times a day and tell you in the app or by e-mail when something new happens.",
  watch: (name: string) => `Watch ${name}`,
  unwatch: (name: string) => `Stop watching ${name}`,
  watching: "You get auto signals about this company",
  inHubspot: "In HubSpot",
  loadError: "Could not load the leads.",
  reanalyzeAll: "Re-analyze all leads",
  reanalyzeAllNote:
    "Reads fresh news, job ads and reports for every lead of this service and updates the ranking. Takes a few minutes; you can keep working.",
  reanalyzing: "Starting…",
} as const

export const matrixCopy = {
  title: "Fit × Signals map",
  accounts: "companies",
  intro:
    "Ranking multiplies fit and signals instead of adding them, so a perfect-fit company with nothing happening and a busy company that is not your ideal customer both rank low. Click a dot to see why it sits there.",
  quadrants: {
    wrongMoment: {
      title: "Right company, wrong moment",
      sub: "Keep watching. Auto signals tell you when something happens.",
    },
    contactNow: { title: "Contact now", sub: "High fit, fresh signals" },
    deprioritise: { title: "Deprioritise" },
    weakFit: {
      title: "Strong signals, weak fit",
      sub: "Check whether your ideal customer is too narrow",
    },
  },
  xAxis: "Buying signals →",
  yAxis: "Fit →",
  legendRisk: "Blockers ≥ 30",
  legendOther: "Other companies",
  cappedNote: "Showing the top 500 companies by priority",
  selected: "Selected",
  priority: "Priority",
  fit: "Fit",
  signals: "Signals",
  blockers: "Blockers",
  noReasons: "No buying signals found yet.",
  openCompany: "Open company",
  howTo: "How to read the quadrants",
  howToLines: [
    {
      lead: "Contact now:",
      text: "call this week. Why-now reasons are fresh, so lead with them.",
    },
    {
      lead: "Wrong moment:",
      text: "ideal customers with nothing happening. Watch them; a new CIO or a cost programme moves them right.",
    },
    {
      lead: "Weak fit:",
      text: "real activity at companies that are not your ideal customer. Several of these in one industry suggest widening the ideal customer.",
    },
  ],
  emptyTitle: "Nothing to plot yet",
  emptyBody: "Analyze companies to place them on the map.",
  loadError: "Could not load the matrix.",
} as const

export const viewCopy = {
  label: "View",
  list: "List",
  matrix: "Map",
  matrixTip: "Every lead as a dot: fit across, buying signals up",
} as const

export const analyzeCopy = {
  started: (count: number) =>
    `Analysis started for ${count} ${count === 1 ? "company" : "companies"}. The rows update as each one finishes.`,
  nothingToAnalyze: "There are no leads to re-analyze yet.",
} as const

export const noServicesCopy = {
  title: "No services yet",
  create: "Create a service",
  askAdmin: "Ask an admin to set up a service.",
} as const
