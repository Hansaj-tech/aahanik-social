import { Bone, PageSkeleton } from '@/components/skeletons'

export default function Loading() {
  return (
    <div className="flex flex-col gap-3 px-4 pt-6">
      <h1 className="flex min-h-11 items-center text-display">Feed</h1>
      <PageSkeleton className="flex flex-col gap-3">
        <Bone className="h-60 rounded-[24px]" />
        <Bone className="h-60 rounded-[24px]" />
      </PageSkeleton>
    </div>
  )
}
