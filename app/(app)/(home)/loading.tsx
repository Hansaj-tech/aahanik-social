import { Bone, PageSkeleton } from '@/components/skeletons'

export default function Loading() {
  return (
    <PageSkeleton className="flex flex-col gap-4 px-4 pt-4">
      <Bone className="h-[225px] rounded-2xl" />
      <Bone className="h-[241px] rounded-2xl" />
      <Bone className="h-[158px] rounded-2xl" />
    </PageSkeleton>
  )
}
