'use client'

import { Heading } from 'react-aria-components'
import { Dialog, Modal, ModalOverlay } from '@/components/application/modals/modal'
import { Button } from '@/components/base/buttons/button'

interface ConfirmDialogProps {
  isOpen: boolean
  title: string
  body: string
  confirmLabel?: string
  pending?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** A small reusable "are you sure?" dialog for destructive actions (e.g. deleting an announcement). */
export function ConfirmDialog({ isOpen, title, body, confirmLabel = 'Delete', pending, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={(open) => !open && onCancel()} isDismissable>
      <Modal className="max-w-sm">
        <Dialog className="p-6">
          <Heading slot="title" className="text-heading font-display text-foreground">
            {title}
          </Heading>
          <p className="mt-2 text-body text-muted-foreground">{body}</p>
          <div className="mt-6 flex justify-end gap-3">
            <Button color="secondary" onPress={onCancel} isDisabled={pending}>
              Cancel
            </Button>
            <Button color="primary-destructive" onPress={onConfirm} isDisabled={pending}>
              {pending ? 'Working…' : confirmLabel}
            </Button>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
