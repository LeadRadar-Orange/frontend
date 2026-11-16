import type { LeadDetail, Polarity } from "@/api/generated/model"
import { useTemperatureGuides } from "@/hooks/use-temperature-guides"

import { useSignalFeedback } from "../hooks/use-signal-feedback"
import { groupsOf } from "../lib/score-evidence"
import { SignalCard } from "./signal-card"

/**
 * What stands behind the Signals or Blockers number: every signal of that polarity by question, with the
 * quote, its source and the Correct / Wrong / Not relevant buttons.
 */
export function ScoreEvidence({
  detail,
  serviceId,
  polarity,
}: {
  detail: LeadDetail
  serviceId: string
  polarity: Polarity
}) {
  const { rate, pending } = useSignalFeedback(detail.company.id, serviceId)
  const { guideFor } = useTemperatureGuides()
  const groups = groupsOf(detail, polarity)
  const title = polarity === "positive" ? "Buying signals" : "Blockers"

  return (
    <section
      aria-label={title}
      className="flex flex-col gap-3 rounded-md bg-muted/50 p-3.5"
      data-testid={`score-evidence-${polarity}`}
    >
      {groups.length ? (
        groups.map(({ question, signals }) => (
          <div key={question.id} className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold">{question.text}</span>
            {signals.map((signal) => (
              <SignalCard
                key={signal.id}
                signal={signal}
                guide={guideFor(question.category)}
                pending={pending.has(signal.id)}
                onRate={(verdict) => void rate(signal, question, verdict)}
              />
            ))}
          </div>
        ))
      ) : (
        <p className="m-0 text-[13px] text-muted-foreground">
          {polarity === "positive"
            ? "No buying signals found yet."
            : "No blockers found: nothing makes selling harder right now."}
        </p>
      )}
    </section>
  )
}
