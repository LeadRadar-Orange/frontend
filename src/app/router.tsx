import { createBrowserRouter, Navigate, type RouteObject } from "react-router"

import { AppShell } from "@/app/app-shell"
import { NotFoundPage } from "@/app/not-found-page"
import { movedRoutes } from "@/app/moved-routes"
import { Moved } from "@/app/redirects"
import { RootGate } from "@/app/root-gate"
import { RequireAdmin, RequireAuth } from "@/features/auth/guards"
import { HomePage } from "@/features/home/home-page"
import { LandingPage } from "@/features/landing/landing-page"

/** Every route of the app; `router` mounts them on the browser history, tests on a memory one. */
export const routes: RouteObject[] = [
  {
    path: "/",
    element: <RootGate />,
    children: [
      // Home: how LeadRadar works, in four steps (rendered inside AppShell when signed in)
      {
        index: true,
        element: <HomePage />,
      },
    ],
  },
  {
    path: "/landing",
    element: <LandingPage />,
  },
  {
    path: "/login",
    lazy: {
      Component: async () =>
        (await import("@/features/auth/login-page")).LoginPage,
    },
  },
  {
    path: "/about",
    lazy: {
      Component: async () =>
        (await import("@/features/about/brief-page")).BriefPage,
    },
  },
  {
    path: "/about/market",
    lazy: {
      Component: async () =>
        (await import("@/features/about/market-page")).MarketPage,
    },
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          // Leads: the ranked list for the selected service (features/prospects)
          {
            path: "leads",
            lazy: {
              Component: async () =>
                (await import("@/features/prospects/prospects-page"))
                  .ProspectsPage,
            },
          },
          {
            path: "auto-signals",
            lazy: {
              Component: async () =>
                (await import("@/features/alerts/auto-signals-page"))
                  .AutoSignalsPage,
            },
          },
          // Dashboard: what happened, recent analyses and today's numbers (replaces Activity and Runs)
          {
            path: "dashboard",
            lazy: {
              Component: async () =>
                (await import("@/features/dashboard/dashboard-page"))
                  .DashboardPage,
            },
          },
          {
            path: "companies/:companyId",
            lazy: {
              Component: async () =>
                (await import("@/features/company/company-page")).CompanyPage,
            },
          },
          {
            path: "companies/:companyId/sources",
            lazy: {
              Component: async () =>
                (await import("@/features/company/sources-page")).SourcesPage,
            },
          },
          {
            path: "companies/:companyId/outreach",
            lazy: {
              Component: async () =>
                (await import("@/features/outreach/outreach-page"))
                  .OutreachPage,
            },
          },
          {
            path: "companies",
            lazy: {
              Component: async () =>
                (await import("@/features/accounts/accounts-page"))
                  .AccountsPage,
            },
          },
          {
            path: "quality",
            lazy: {
              Component: async () =>
                (await import("@/features/quality/quality-page")).QualityPage,
            },
          },
          {
            path: "403",
            lazy: {
              Component: async () =>
                (await import("@/features/auth/forbidden-page")).ForbiddenPage,
            },
          },
          {
            path: "settings/:serviceId/questions",
            lazy: {
              Component: async () =>
                (await import("@/features/settings/questions/questions-page"))
                  .QuestionsPage,
            },
          },
          {
            path: "settings/:serviceId/icp",
            lazy: {
              Component: async () =>
                (await import("@/features/settings/icp/icp-page")).IcpPage,
            },
          },
          {
            path: "settings",
            element: <RequireAdmin />,
            children: [
              {
                index: true,
                element: <Navigate to="/settings/services" replace />,
              },
              {
                path: "services",
                lazy: {
                  Component: async () =>
                    (await import("@/features/settings/services/services-page"))
                      .ServicesPage,
                },
              },
              {
                path: "users",
                lazy: {
                  Component: async () =>
                    (await import("@/features/settings/users/users-page"))
                      .UsersPage,
                },
              },
              {
                path: ":serviceId/rules",
                lazy: {
                  Component: async () =>
                    (await import("@/features/settings/rules/rules-page"))
                      .RulesPage,
                },
              },
              {
                path: ":serviceId/scoring",
                lazy: {
                  Component: async () =>
                    (await import("@/features/settings/scoring/scoring-page"))
                      .ScoringPage,
                },
              },
            ],
          },
          ...movedRoutes.map((route) => ({
            path: route.from.slice(1),
            element: <Moved route={route} />,
          })),
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
