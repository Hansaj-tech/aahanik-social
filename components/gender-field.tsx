import { Select } from '@/components/base/select/select'
import { LockNote } from '@/components/lock-note'
import type { Gender } from '@/lib/constants'

/** Asked only so names can be shown with "bhai" or "ben" (lib/format.ts). */
export function GenderField({ value, onChange }: { value: Gender | null; onChange: (g: Gender) => void }) {
  return (
    <Select
      label="Gender"
      placeholder="Select your gender"
      hint={<LockNote>You can’t change this later. It adds bhai or ben to your name.</LockNote>}
      selectedKey={value}
      onSelectionChange={(key) => onChange(key as Gender)}
      items={[
        { id: 'male', label: 'Male' },
        { id: 'female', label: 'Female' },
      ]}
    >
      {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
    </Select>
  )
}
