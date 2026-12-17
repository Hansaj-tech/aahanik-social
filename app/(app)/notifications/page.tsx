import { requireUserPage, toActor } from '@/lib/dal/session'
import { listForUser } from '@/lib/dal/announcements'
import { BackLink } from '@/components/back-link'
import { NotificationsList } from '@/components/notifications-list'

export default async function NotificationsPage() {
  const me = await requireUserPage()
  const announcements = await listForUser(toActor(me))

  return (
    <div className="flex flex-col gap-4 px-4 pb-24 pt-2">
      <BackLink fallback="/feed" />
      <h1 className="text-display">Notifications</h1>
      <NotificationsList announcements={announcements} />
    </div>
  )
}
