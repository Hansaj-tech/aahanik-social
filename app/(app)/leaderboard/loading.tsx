import { Bone, PageSkeleton } from '@/components/skeletons'

export default function Loading() {
  return (
    <div className="flex min-h-[calc(100dvh-64px-env(safe-area-inset-bottom))] flex-col">
      <div className="flex items-center justify-between gap-3 px-4 pt-4">
        <h1 className="text-display text-ink">Leaderboard</h1>
        {/* eslint-disable-next-line @next/next/no-img-element -- a small fixed picture, already at its final size */}
        <img src="/trophy.webp" alt="" width={88} height={88} className="h-22 w-22 shrink-0" />
      </div>
      <div className="h-[372px]" />
      <PageSkeleton className="-mt-6 flex flex-1 flex-col gap-3 rounded-t-[28px] bg-background px-4 pt-4">
        <Bone className="h-17 bg-surface" />
        <Bone className="h-17 bg-surface" />
        <Bone className="h-17 bg-surface" />
      </PageSkeleton>
    </div>
  )
}
