'use client'

import { ChevronLeft, ChevronRight } from '@/components/icons'
import { Button } from '@/components/base/buttons/button'
import type { ChaturmasStrings } from '@/lib/chaturmas-i18n'
import { Select } from '@/components/base/select/select'

interface DayPickerProps {
  selectedDay: number
  maxDay: number
  onSelectDay: (day: number) => void
  strings: ChaturmasStrings
}

export function DayPicker({ selectedDay, maxDay, onSelectDay, strings }: DayPickerProps) {
  const days = Array.from({ length: maxDay }, (_, i) => i + 1)

  return (
    <div className="flex items-center gap-2">
      <Button
        color="secondary"
        size="sm"
        isDisabled={selectedDay <= 1}
        onPress={() => onSelectDay(selectedDay - 1)}
        iconLeading={ChevronLeft}
        aria-label={strings.previousDay}
      />
      <Select
        selectedKey={String(selectedDay)}
        onSelectionChange={(key) => {
          const v = String(key)
          onSelectDay(Number(v))
        }}
        items={[...days.map((d) => ({ id: String(d), label: `${strings.day} ${d}` }))]}
        aria-label={strings.day}
        className="min-w-0 flex-1"
      >
        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
      </Select>
      <Button
        color="secondary"
        size="sm"
        isDisabled={selectedDay >= maxDay}
        onPress={() => onSelectDay(selectedDay + 1)}
        iconLeading={ChevronRight}
        aria-label={strings.nextDay}
      />
    </div>
  )
}
