import { requireUserPage, toActor } from '@/lib/dal/session'
import { getBirthdaysToday } from '@/lib/dal/users'
import { BackLink } from '@/components/back-link'
import { TapLink } from '@/components/tap-link'
import { UserAvatar } from '@/components/user-avatar'

export default async function BirthdaysPage() {
  const me = await requireUserPage()
  const people = await getBirthdaysToday(toActor(me))

  return (
    <div className="flex flex-col gap-4 px-4 pb-24 pt-2">
      <BackLink fallback="/feed" />
      <h1 className="text-display text-orange-900 dark:text-ink">🎂 Birthdays today</h1>

      {people.length === 0 ? (
        <div className="rounded-3xl border border-orange-100 bg-white px-6 py-12 text-center shadow-card dark:border-hairline dark:bg-background">
          <h2 className="text-heading font-display text-orange-900 dark:text-ink">No birthdays today</h2>
          <p className="mx-auto mt-2 max-w-[40ch] text-body text-muted-foreground">Check back another day — this shows everyone in {me.kshetra} whose birthday falls today.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {people.map((p) => (
            <li key={p.id}>
              <TapLink
                href={`/u/${p.username}`}
                className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-card dark:bg-background"
              >
                <UserAvatar name={p.displayName} src={p.avatarUrl} className="h-11 w-11" />
                <span className="text-body font-medium text-foreground">{p.displayName}</span>
              </TapLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
