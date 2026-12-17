'use client'

import { useState } from 'react'
import { Heading } from 'react-aria-components'
import { toast } from 'sonner'
import { Dialog, Modal, ModalOverlay } from '@/components/application/modals/modal'
import { Share } from '@/components/icons'
import { BADGE_TIERS } from '@/lib/constants'
import { shareImage } from '@/lib/share-image'

/** Shown once, the moment a new badge tier is reached (lastCelebratedBadgeIndex, server-tracked,
 * ratchets up so this never repeats) — mirrors components/home/celebration.tsx's pattern, plus a
 * Share button that turns the moment into an image via /api/share-card/me. */
export function BadgeCelebration({ tierIndex, rajipo, isOpen, onClose }: { tierIndex: number | null; rajipo: number; isOpen: boolean; onClose: () => void }) {
  const [sharing, setSharing] = useState(false)
  if (tierIndex === null) return null
  const tier = BADGE_TIERS[Math.min(tierIndex, BADGE_TIERS.length - 1)]

  const share = async () => {
    setSharing(true)
    const ok = await shareImage(`/api/share-card/me?variant=badge&tier=${tierIndex}`, 'aahanik-badge.png', `${tier.name} Badge unlocked!`)
    setSharing(false)
    if (!ok) toast.error('Could not share right now')
  }

  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={(open) => !open && onClose()} isDismissable className="bg-black/40 pb-[calc(16px+env(safe-area-inset-bottom))] backdrop-blur-none">
      <Modal className="max-w-sm rounded-[24px] sm:rounded-[24px]" style={{ background: `linear-gradient(160deg, ${tier.color}, #1c1c1e)` }}>
        <Dialog className="p-6 text-center text-white">
          <div className="text-[64px] leading-none">{tier.emoji}</div>
          <Heading slot="title" className="mt-3 text-display font-display">
            {tier.name} Badge Unlocked!
          </Heading>
          <p className="mt-1 text-body text-white/90">{rajipo.toLocaleString('en-IN')} Rajipo and counting. Jai Swaminarayan.</p>
          <div className="mt-6 flex flex-col gap-2">
            <button
              type="button"
              onClick={share}
              disabled={sharing}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white text-body font-medium text-ink outline-white transition-transform duration-150 active:scale-[0.98] disabled:opacity-60"
            >
              <Share className="h-[18px] w-[18px]" />
              {sharing ? 'Preparing…' : 'Share'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-12 w-full items-center justify-center rounded-full bg-white/15 text-body font-medium text-white transition-transform duration-150 active:scale-[0.98]"
            >
              Continue
            </button>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
