'use client'

import { useState } from 'react'
import { Heading } from 'react-aria-components'
import { toast } from 'sonner'
import { Button } from '@/components/base/buttons/button'
import { Share } from '@/components/icons'
import { MedalImage } from '@/components/medals/medal-image'
import { Sheet } from '@/components/sheet'
import { isEarned, MEDALS, progress, type MedalId, type MedalStats } from '@/lib/medals'
import { shareImage } from '@/lib/share-image'

/** One medal up close, or several that were earned together. `isNew` is the moment of earning. */
export function MedalDialog({ ids, stats, isNew = false, onClose }: { ids: MedalId[]; stats: MedalStats; isNew?: boolean; onClose: () => void }) {
  // Kept while the drawer closes, so it doesn't empty first.
  const [last, setLast] = useState(ids)
  if (ids.length && ids !== last) setLast(ids)
  const [sharing, setSharing] = useState(false)
  const shown = MEDALS.filter((m) => (ids.length ? ids : last).includes(m.id))
  const medal = shown.length === 1 ? shown[0] : undefined
  const earned = isNew || (!!medal && isEarned(medal, stats))

  const share = async () => {
    if (!medal) return
    setSharing(true)
    const ok = await shareImage(`/api/share-card/me?variant=medal&id=${medal.id}`, 'aahanik-medal.png', `${medal.name} medal`)
    setSharing(false)
    if (!ok) toast.error('Could not share right now')
  }

  return (
    <Sheet
      isOpen={ids.length > 0}
      onClose={onClose}
      className="bg-background"
      action={
        isNew && (
          <Button size="lg" onPress={onClose} className="w-full">
            Continue
          </Button>
        )
      }
      style={medal && earned ? { background: `linear-gradient(205deg, ${medal.colors[0]}, color-mix(in srgb, ${medal.colors[1]} 65%, var(--background)) 34%, var(--background) 70%)` } : undefined}
    >
      <div className="flex min-h-full flex-col justify-center text-center">
        {medal ? (
          <>
            <MedalImage medal={medal} earned={earned} large className="medal-in mx-auto w-60" />
            <Heading slot="title" className="mt-4 text-display font-display">
              {medal.name}
            </Heading>
            <p className="mt-1 text-body text-ink-soft">{medal.how}</p>
            {!earned && (
              <p className="mt-1 text-body font-medium tabular-nums">
                {progress(medal, stats).toLocaleString('en-IN')} of {medal.goal.toLocaleString('en-IN')}
              </p>
            )}
          </>
        ) : (
          <>
            <Heading slot="title" className="mt-2 text-display font-display">
              {shown.length} new medals
            </Heading>
            <ul className="mt-6 flex flex-wrap justify-center gap-x-3 gap-y-4">
              {shown.map((m) => (
                <li key={m.id} className="w-24">
                  <MedalImage medal={m} earned className="medal-in mx-auto w-20" />
                  <span className="mt-1 block text-caption font-medium">{m.name}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {medal && earned && (
          <Button color="tertiary" onPress={share} isDisabled={sharing} iconLeading={<Share data-icon="leading" />} className="mt-3 self-center">
            {sharing ? 'Preparing…' : 'Share'}
          </Button>
        )}
      </div>
    </Sheet>
  )
}
