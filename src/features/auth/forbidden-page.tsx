import { Link } from "react-router"

import { EmptyState } from "@/components/common/states"
import { Button } from "@/components/ui/button"

export function ForbiddenPage() {
  return (
    <EmptyState
      className="my-auto"
      title="This page is for admins"
      actions={
        <Button nativeButton={false} render={<Link to="/" />}>
          Go to Home
        </Button>
      }
    >
      Services, questions, the ideal customer profile, rules and scoring are
      configured by an admin. Ask one to change them for you.
    </EmptyState>
  )
}
