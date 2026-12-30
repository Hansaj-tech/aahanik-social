'use client'

import { X } from '@/components/icons'
import { Dialog, Modal, ModalOverlay } from '@/components/application/modals/modal'

/** The whole, uncropped photo — tapping a ગુણ's cropped thumbnail opens this instead of navigating. */
export function PhotoLightbox({ src, isOpen, onOpenChange }: { src: string; isOpen: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={onOpenChange} isDismissable className="items-center justify-center bg-black/90 px-4 py-4 backdrop-blur-none sm:px-8">
      <Modal className="max-h-none w-auto max-w-full rounded-none bg-transparent align-middle shadow-none">
        <Dialog aria-label="Photo" className="relative flex max-h-[inherit] w-auto items-center justify-center overflow-visible">
          {/* eslint-disable-next-line @next/next/no-img-element -- served from our own private-blob proxy, not worth an allowlist */}
          <img src={src} alt="" className="max-h-[calc(var(--visual-viewport-height)-64px)] w-auto max-w-full rounded-lg object-contain" />
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            autoFocus
            aria-label="Close"
            className="absolute -top-3 right-0 flex h-11 w-11 items-center justify-center rounded-full bg-black/50 text-white sm:-right-3"
          >
            <X className="h-5 w-5" />
          </button>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
