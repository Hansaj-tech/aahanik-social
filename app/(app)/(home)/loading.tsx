import { Bone, PageSkeleton } from '@/components/skeletons'

export default function Loading() {
  return (
    <PageSkeleton className="flex flex-col gap-3 px-4 pt-4">
      <Bone className="h-[288px] rounded-[24px]" />
      <Bone className="mt-6 h-7 w-44" />
      <Bone className="h-[180px] rounded-[24px]" />
      <Bone className="h-[288px] rounded-[24px]" />
    </PageSkeleton>
  )
}
