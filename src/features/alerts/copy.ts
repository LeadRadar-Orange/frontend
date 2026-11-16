export const copy = {
  title: "Auto signals",
  subtitle:
    "We watch your companies for you and tell you when something worth a call happens.",
  create: "New auto signal",

  tabs: {
    inbox: "Inbox",
    rules: "My auto signals",
    label: "Auto signals",
  },

  inbox: {
    all: "All",
    unread: "Unread",
    filterLabel: "Show",
    markAll: "Mark all as read",
    markedAll: (count: number) =>
      count === 1
        ? "1 auto signal marked as read"
        : `${count} auto signals marked as read`,
    open: "Open lead",
    showSignal: "Show the details",
    hideSignal: "Hide the details",
    markRead: "Mark as read",
    newCompany: "New company",
    newCompanyTip:
      "Found in the news. We added it to your companies and scored it for you.",
    source: (name: string) => `— ${name}`,
    openSource: "open source ↗",
    whyItMatters: "Why it matters",
    whyNow: "Why now",
    tierChange: (from: string, to: string, priority: number) =>
      `${from} → ${to} · priority ${priority}`,
    tierNew: (to: string, priority: number) =>
      `Now ${to} · priority ${priority}`,
    feedback: {
      question: "Is this right?",
      saved: {
        correct: "Marked correct",
        incorrect: "Marked wrong: it no longer counts in the score",
        irrelevant: "Marked not relevant",
      },
      removed: "Vote removed",
      gone: "A newer analysis replaced this signal. Open the lead to rate the current one.",
      goneNote:
        "A newer analysis replaced this signal: rate the current one on the lead.",
      error: "Couldn't save your vote. Try again.",
    },
    emailSent: "Also sent by e-mail",
    emailQueued: "In the next e-mail digest",
    emptyTitle: "No auto signals yet",
    emptyBody:
      "Set up an auto signal, or watch a company, and we will tell you here when something happens.",
    emptyUnread: "You are all caught up.",
    loadError: "Could not load your auto signals.",
    by: (name: string) => `by “${name}”`,
    kinds: { tier: "Lead status changed", signal: "Something happened" },
  },

  rules: {
    emptyTitle: "You have no auto signals yet",
    emptyBody:
      "An auto signal watches your companies for you: new hiring, a new boss, budget cuts, a cyber attack. Tick what matters to you; we do the rest.",
    watchingTitle: "Companies you watch",
    watchingBody:
      "Any new signal about these companies reaches you right away.",
    stopWatching: "Stop watching",
    edit: "Edit",
    delete: "Delete",
    deleteTitle: (name: string) => `Delete “${name}”?`,
    deleteBody:
      "You will stop getting these auto signals. Signals you already got stay in the inbox.",
    cancel: "Cancel",
    deleted: "Auto signal deleted",
    paused: "Auto signal paused",
    resumed: "Auto signal switched on",
    toggle: (name: string) => `Switch “${name}” on or off`,
    lastMonth: (count: number) =>
      count === 0
        ? "Would not have alerted you in the last 30 days"
        : `Would have alerted you ${count} ${count === 1 ? "time" : "times"} in the last 30 days`,
    lastMonthLoading: "Checking the last 30 days…",
    loadError: "Could not load your auto signals.",
  },

  editor: {
    newTitle: "New auto signal",
    editTitle: "Edit auto signal",
    description:
      "Three quick choices. We check your companies several times a day and tell you only when something matches.",

    whoTitle: "Which companies?",
    companyModes: {
      all: "All my companies",
      watched: "Only companies I watch",
      specific: "Pick companies",
      like: "Companies like my ideal customer",
    },
    companyModeHints: {
      all: "Every company in your list, for the service you are selling.",
      specific: "Search by name and add the ones you care about.",
      like: "By market, industry and size — also companies that are not in your list yet.",
    },
    icpFromService:
      "Filled in from the ideal customer of the service. Change anything you like.",
    employees: "Employees",
    employeesFrom: "From",
    employeesTo: "to",
    employeesAny: "any",
    newCompanies: "Also new companies from the news",
    newCompaniesHint:
      "When the news reports one of the topics below at a company that fits and is not in your list, we add it, score it and tell you. Medium or hotter signals only, in a daily e-mail.",
    watchedHint: (count: number) =>
      count === 0
        ? "You do not watch any company yet: press the bell on a company to start."
        : `The ${count} ${count === 1 ? "company" : "companies"} you pressed the bell on.`,
    companySearch: "Search companies by name",
    companyNone: "No company found.",

    whenTitle: "Tell me when…",
    whenHint: "Tick everything you want to hear about. One sentence each.",
    becomesHot: "A lead becomes Hot",
    becomesHotBody:
      "A company moves up to Hot · contact now for the service you are selling.",
    hiringSpike: (jobs: number) =>
      `A hiring spike: ${jobs}+ job posts in a day`,
    hiringSpikeBody:
      "Many new job posts in 24 hours: a project has just been funded.",
    jobsLabel: "Job posts per day",
    strongOnly: "Only strong signals",
    strongOnlyHint:
      "Skip vague hints and tell me only about clear, specific news.",

    howTitle: "How to notify",
    inapp: "In the app",
    inappHint: "Always on: the inbox and the bell at the top of every page.",
    email: "Also by e-mail",
    emailHint: (address: string, withNews = false) =>
      withNews
        ? `We send a short e-mail to ${address} twice a day when something matched, and new companies from the news once a day.`
        : `We send a short e-mail to ${address} twice a day when something matched.`,

    name: "Name",
    nameHint:
      "Made from your choices. Change it if you like; it is shown in the inbox.",

    previewTitle: "Last 30 days",
    previewCount: (count: number, withNews = false) =>
      count === 0
        ? withNews
          ? "Nothing at the companies already in your list in the last 30 days."
          : "This would not have alerted you in the last 30 days. Try more topics or more companies."
        : `This would have alerted you ${count} ${count === 1 ? "time" : "times"} in the last 30 days, for example:`,
    previewNewCompanies: (count: number) =>
      count === 0
        ? "It would not have found new companies in the news."
        : `It would also have added ${count} new ${count === 1 ? "company" : "companies"} from the news.`,
    previewLoading: "Checking the last 30 days…",
    previewError: "Could not preview this auto signal.",

    savesSeveral: (count: number) =>
      `Saved as ${count} auto signals: one per kind of event.`,
    cancel: "Cancel",
    save: "Save auto signal",
    saving: "Saving…",
    created: (count: number) =>
      count === 1 ? "Auto signal created" : `${count} auto signals created`,
    createdBody: "We will tell you when something matches.",
    saved: "Auto signal saved",
  },
} as const
