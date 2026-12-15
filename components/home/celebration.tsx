'use client'

import { FullDayIcon, StreakIcon } from '@/components/icons'
import { Heading } from 'react-aria-components'
import { Dialog, Modal, ModalOverlay } from '@/components/application/modals/modal'
import { ProgressRing } from '@/components/progress-ring'

const KEY = 'aahanik-celebrated'

/** True the first time it is called for a date, so re-ticking the last task does not celebrate again. */
export function shouldCelebrate(date: string): boolean {
  try {
    if (window.localStorage.getItem(KEY) === date) return false
    window.localStorage.setItem(KEY, date)
  } catch {
    /* storage blocked: celebrate anyway */
  }
  return true
}

/** Shown once a day, when the last main task is ticked. */
export function Celebration({ isOpen, total, streak, onClose }: { isOpen: boolean; total: number; streak: number; onClose: () => void }) {
  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={(open) => !open && onClose()} isDismissable className="bg-black/40 pb-[calc(16px+env(safe-area-inset-bottom))] backdrop-blur-none">
      <Modal className="max-w-sm rounded-[24px] [background:var(--gradient-joy)] sm:rounded-[24px]">
        <Dialog className="p-6 text-center text-white">
          <div className="flex justify-center">
            <ProgressRing value={1} size={112} stroke={10} color="#ffffff">
              <FullDayIcon className="h-16 w-16 text-genda" />
            </ProgressRing>
          </div>
          <Heading slot="title" className="mt-4 text-display font-display">
            100% Aahanik
          </Heading>
          <p className="mt-1 text-body text-white/90">All {total} done today. Jai Swaminarayan.</p>
          <p className="mt-4 inline-flex items-center gap-2 text-body text-white/90">
            <StreakIcon aria-hidden className="h-4 w-4 text-genda" />
            <span>
              <span className="font-medium text-white">{streak}</span> {streak === 1 ? 'day' : 'days'} in a row
            </span>
          </p>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-white text-body font-medium text-ink outline-white transition-transform duration-150 active:scale-[0.98]"
          >
            Continue
          </button>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
