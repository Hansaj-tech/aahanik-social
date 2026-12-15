import { Bone, PageSkeleton } from '@/components/skeletons'

export default function Loading() {
  return (
    <PageSkeleton className="flex flex-col gap-4 px-4 pt-6">
      <Bone className="h-[74px] w-3/4" />
      <Bone className="h-11 rounded-full" />
      <Bone className="h-96 rounded-[24px]" />
    </PageSkeleton>
  )
}
