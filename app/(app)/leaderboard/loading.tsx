import { Bone, PageSkeleton } from '@/components/skeletons'

export default function Loading() {
  return (
    <div className="-mt-[env(safe-area-inset-top)] flex min-h-[calc(100dvh-64px-env(safe-area-inset-bottom))] flex-col [background:var(--gradient-stage)]">
      <div className="px-4 pt-[env(safe-area-inset-top)] text-white">
        <h1 className="flex min-h-11 items-center pt-6 text-display">Leaderboard</h1>
      </div>
      <div className="h-[360px]" />
      <PageSkeleton className="flex flex-1 flex-col gap-3 rounded-t-[28px] bg-background px-4 pt-6">
        <Bone className="h-[68px] bg-surface" />
        <Bone className="h-[68px] bg-surface" />
        <Bone className="h-[68px] bg-surface" />
      </PageSkeleton>
    </div>
  )
}
