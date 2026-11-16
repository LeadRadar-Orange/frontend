export const tuningCopy = {
  preview: {
    checking: "Checking…",
    empty: "No change to current leads.",
    error: "Could not check the effect on current leads.",
    up: (count: number) => `↑ ${count} moved up`,
    down: (count: number) => `↓ ${count} moved down`,
    dropped: (count: number) => `${count} dropped out`,
    reanalysis:
      "The meaning changed — new signals show up after the next analysis of your companies.",
  },
  history: {
    title: "History",
    empty: "No changes yet.",
    loadError: "Could not load history.",
    revert: "Revert",
    reverting: "Reverting…",
    reverted: "Reverted. Questions, the ICP and leads were reloaded.",
    show: "Show changes",
    hide: "Hide changes",
    leadsChanged: (count: number) =>
      `${count} ${count === 1 ? "lead" : "leads"} changed tier`,
  },
} as const
