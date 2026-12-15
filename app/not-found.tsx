import { Button } from '@/components/base/buttons/button'
import { FlowerLotusIcon } from '@phosphor-icons/react/dist/ssr'

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <FlowerLotusIcon weight="duotone" className="h-12 w-12 text-fg-brand-primary" />
      <div>
        <h1 className="font-display text-heading">Page not found</h1>
        <p className="mt-1 text-body text-muted-foreground">This page may have moved, or never existed.</p>
      </div>
      <Button href="/">Back to Aahanik</Button>
    </div>
  )
}
