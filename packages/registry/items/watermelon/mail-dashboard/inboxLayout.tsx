import { WorkspaceLayout } from "./workspace-layout"
import { MailList } from "./mail-list"
import { mails } from "./data"

export default function InboxLayout({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceLayout
      list={<MailList mails={mails} />}
      content={children}
    />
  )
}
