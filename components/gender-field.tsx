import { SegmentedButtons } from '@/components/segmented'
import type { Gender } from '@/lib/constants'

/** Asked only so names can be shown with "bhai" or "ben" (lib/format.ts). */
export function GenderField({ value, onChange }: { value: Gender | null; onChange: (g: Gender) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm font-medium text-secondary">Gender</p>
      <SegmentedButtons
        label="Gender"
        value={value}
        onChange={onChange}
        items={[
          { id: 'male', label: 'Male' },
          { id: 'female', label: 'Female' },
        ]}
      />
      <p className="text-sm text-tertiary">So your name is shown with bhai or ben. You can’t change this later.</p>
    </div>
  )
}
