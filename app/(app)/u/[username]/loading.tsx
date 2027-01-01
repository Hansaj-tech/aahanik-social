import { Bone, PageSkeleton } from '@/components/skeletons'

export default function Loading() {
  return (
    <PageSkeleton className="flex flex-col items-center px-4 pt-6">
      <Bone className="h-14 w-14 rounded-full" />
      <Bone className="mt-3 h-7 w-44" />
      <Bone className="mt-1 h-4 w-28" />
      <Bone className="mt-6 h-11 w-full" />
      <Bone className="mt-6 h-10 w-full rounded-full" />
      <Bone className="mt-8 h-[84px] w-full" />
    </PageSkeleton>
  )
}
