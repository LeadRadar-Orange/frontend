import { Link } from "react-router"

import { PageHeader } from "@/components/common/page-header"
import { EmptyState } from "@/components/common/states"
import { Button } from "@/components/ui/button"

export function ServiceNotFound({
  title,
  message,
  action,
  canManage = true,
}: {
  title: string
  message: string
  action: string
  canManage?: boolean
}) {
  return (
    <>
      <PageHeader title={title} />
      <EmptyState
        title={message}
        actions={
          <Button
            nativeButton={false}
            render={<Link to={canManage ? "/settings/services" : "/leads"} />}
          >
            {canManage ? action : "Back to leads"}
          </Button>
        }
      />
    </>
  )
}
