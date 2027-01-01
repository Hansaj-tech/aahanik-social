import { Heading } from 'react-aria-components'
import { Dialog, Modal, ModalOverlay } from '@/components/application/modals/modal'
import { Button } from '@/components/base/buttons/button'
import { X } from '@/components/icons'
import { cn } from '@/lib/utils'

/** The one bottom drawer. Every drawer in the app is this size, with its action button in the same
 * place at the bottom, above the keyboard when it is open. What is in between scrolls if it doesn't fit. */
export function Sheet({
  title,
  isOpen,
  onClose,
  action,
  withX,
  className,
  style,
  children,
}: {
  /** Left out when the content brings its own Heading. */
  title?: string
  isOpen: boolean
  onClose: () => void
  /** The button at the bottom, `size="lg"` and full width. A white Done unless something else is given. */
  action?: React.ReactNode
  /** A close cross beside the title, for when the bottom holds something other than a button. */
  withX?: boolean
  /** For the drawer's own background. */
  className?: string
  style?: React.CSSProperties
  children: React.ReactNode
}) {
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      isDismissable
      className="bg-black/40 px-0 pb-[calc(100dvh-var(--visual-viewport-height))] backdrop-blur-none [--modal-pb:0px] sm:px-8 sm:pb-(--modal-pb) sm:[--modal-pb:32px]"
    >
      <Modal
        style={style}
        className={(s) =>
          cn(
            'h-[560px] rounded-b-none rounded-t-[28px] sm:max-w-md sm:rounded-[28px]',
            s.isEntering && 'max-sm:slide-in-from-bottom',
            s.isExiting && 'max-sm:slide-out-to-bottom',
            className,
          )
        }
      >
        <Dialog className="flex h-full flex-col overflow-hidden text-ink">
          <span aria-hidden className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-ink/20" />
          {title && <Heading slot="title" className="shrink-0 px-4 py-4 font-display text-title font-bold">{title}</Heading>}
          {/* Fades out over the last 16, so a long list doesn't look cut off above the button. */}
          {withX && (
            <button type="button" aria-label="Close" onClick={onClose} className="absolute right-1 top-6 flex h-11 w-11 items-center justify-center text-muted-foreground transition-[scale,opacity] duration-150 active:scale-90 active:opacity-60">
              <X className="h-5 w-5" />
            </button>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 [mask-image:linear-gradient(to_bottom,black_calc(100%-16px),transparent)]">{children}</div>
          <footer className="relative shrink-0 px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-2">
            {action || (
              // White in dark mode too: closing is not a main action.
              <Button color="secondary" size="lg" onPress={onClose} className="w-full dark:bg-white dark:text-black dark:hover:bg-white/90 dark:hover:text-black">
                Done
              </Button>
            )}
          </footer>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
