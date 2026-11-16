export const homeCopy = {
  title: "Home",
  greeting: (hour: number, name: string | null) => {
    const part =
      hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"
    return name ? `${part}, ${name}` : part
  },

  howItWorks: {
    title: "How LeadRadar works",
    subtitle:
      "Four steps. Each one is a page in the menu on the left; start at the top.",
    steps: [
      {
        title: "Add or find companies",
        body: "Add the companies you want to sell to, import a list, or let us find new ones that look like your best customers.",
        link: "Go to Companies",
        to: "/companies",
      },
      {
        title: "Analyze them",
        body: "Pick companies and press Analyze. We read their news, job ads, reports and website and rank each one.",
        link: "Analyze companies",
        to: "/companies",
      },
      {
        title: "Read the Leads list, Hot first",
        body: "Hot · contact now, Warm · nurture, Cold · watch. Every lead says what is happening at the company and why it matters for you.",
        link: "Open Leads",
        to: "/leads",
      },
      {
        title: "Turn on auto signals",
        body: "Tell us what to watch for (hiring, a new boss, a cyber attack) and we tell you when it happens.",
        link: "Set up auto signals",
        to: "/auto-signals",
      },
    ],
  },

  service: {
    label: "Your current service:",
    switch: "switch",
    hint: "Every page shows leads and signals for this service only. Change it in the menu on the left.",
    none: "No service yet",
    noneHint: "Ask an admin to set up a service before you start.",
  },
} as const
