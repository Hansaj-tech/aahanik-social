import { Bone, PageSkeleton } from '@/components/skeletons'

export default function Loading() {
  return (
    <PageSkeleton className="px-4 pt-[17px]">
      <Bone className="h-9 w-32" />
      <Bone className="mt-4 h-[480px]" />
    </PageSkeleton>
  )
}
