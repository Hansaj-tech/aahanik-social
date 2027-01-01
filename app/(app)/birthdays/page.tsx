import { requireUserPage, toActor } from '@/lib/dal/session'
import { getBirthdaysToday } from '@/lib/dal/users'
import { localDateFor } from '@/lib/policy'
import { BackLink } from '@/components/back-link'
import { BirthdaysView } from '@/components/birthdays-view'

export default async function BirthdaysPage() {
  const me = await requireUserPage()
  const people = await getBirthdaysToday(toActor(me), localDateFor(me.timezone))

  return (
    <>
      <BackLink fallback="/feed" />
      <div className="flex flex-col gap-4 px-4 pb-6 pt-1">
        <BirthdaysView myKshetra={me.kshetra} myId={me.uid} initial={people} />
      </div>
    </>
  )
}
