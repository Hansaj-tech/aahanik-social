import { Bone, PageSkeleton } from '@/components/skeletons'

export default function Loading() {
  return (
    <PageSkeleton>
      <div className="h-24 [background:var(--gradient-band)]" />
      <div className="flex flex-col gap-3 px-4">
        <Bone className="-mt-11 h-[88px] w-[88px] rounded-full ring-4 ring-white" />
        <Bone className="h-9 w-52" />
        <Bone className="h-6 w-40" />
        <Bone className="mt-3 h-52 rounded-[24px]" />
      </div>
    </PageSkeleton>
  )
}
