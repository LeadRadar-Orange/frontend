import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"

import { apiPaths, invalidateApi } from "@/api/cache"
import type { NotificationRow } from "@/api/extra"
import {
  useFeedbackSignal,
  useWithdrawSignalFeedback,
} from "@/api/generated/feedback/feedback"
import { getListNotificationsQueryKey } from "@/api/generated/alerts/alerts"
import type { SignalVerdict } from "@/api/generated/model"
import { ApiError } from "@/api/mutator"

import { copy } from "../copy"

/**
 * ✓ Correct / ✕ Wrong / ⊘ Not relevant on the signal of an inbox item: the same votes as on the lead card,
 * optimistic. A 404 means a newer analysis replaced the signal: the item keeps its snapshot, the buttons go.
 */
export function useNotificationFeedback() {
  const queryClient = useQueryClient()
  const vote = useFeedbackSignal({ mutation: { meta: { errorToast: false } } })
  const withdraw = useWithdrawSignalFeedback({
    mutation: { meta: { errorToast: false } },
  })
  const [gone, setGone] = useState<ReadonlySet<string>>(() => new Set())
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set())

  const setMine = (signalId: string, verdict: SignalVerdict | null) =>
    queryClient.setQueriesData<NotificationRow[]>(
      { queryKey: getListNotificationsQueryKey() },
      (rows) =>
        rows?.map((row) =>
          row.signal?.id === signalId
            ? { ...row, signal: { ...row.signal, my_feedback: verdict } }
            : row
        )
    )
  const mark = (signalId: string, busy: boolean) =>
    setPending((current) => {
      const next = new Set(current)
      if (busy) next.add(signalId)
      else next.delete(signalId)
      return next
    })

  async function rate(row: NotificationRow, verdict: SignalVerdict | null) {
    const signal = row.signal
    if (!signal || pending.has(signal.id) || verdict === signal.my_feedback)
      return
    mark(signal.id, true)
    setMine(signal.id, verdict)
    try {
      if (verdict)
        await vote.mutateAsync({
          id: signal.id,
          data: {
            verdict,
            ...(row.service_id ? { service_id: row.service_id } : {}),
          },
        })
      else await withdraw.mutateAsync({ id: signal.id })
      toast.success(
        verdict
          ? copy.inbox.feedback.saved[verdict]
          : copy.inbox.feedback.removed
      )
      // A vote can move the lead's score, the list and the accuracy page.
      void invalidateApi(
        queryClient,
        apiPaths.notifications,
        apiPaths.leads,
        apiPaths.quality
      )
    } catch (error) {
      setMine(signal.id, signal.my_feedback)
      if (error instanceof ApiError && error.status === 404) {
        setGone((current) => new Set(current).add(signal.id))
        toast(copy.inbox.feedback.gone)
      } else toast.error(copy.inbox.feedback.error)
    } finally {
      mark(signal.id, false)
    }
  }

  return { rate, pending, gone }
}
