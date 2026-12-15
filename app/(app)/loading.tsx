import { Bone, PageSkeleton } from '@/components/skeletons'

/** For pages without their own loading.tsx: a title and one card. */
export default function Loading() {
  return (
    <PageSkeleton className="flex flex-col gap-4 px-4 pt-6">
      <Bone className="h-9 w-48" />
      <Bone className="h-64 rounded-[24px]" />
    </PageSkeleton>
  )
}
