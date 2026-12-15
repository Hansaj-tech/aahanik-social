'use client'

import { Fragment } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { Dropdown } from '@/components/base/dropdown/dropdown'
import { ChevronDown } from '@/components/icons'
import { cn } from '@/lib/utils'

export interface FilterSection {
  title: string
  value: string
  options: { id: string; label: string }[]
  onChange: (id: string) => void
}

/** A quiet filter: plain text with a caret, at the end of the title row. The menu holds the choices. */
export function FilterMenu({ label, sections, className }: { label: string; sections: FilterSection[]; className?: string }) {
  return (
    <Dropdown.Root>
      <AriaButton
        aria-label={`Showing ${label}. Change filter`}
        className={cn('-mr-2 inline-flex h-11 shrink-0 items-center gap-1 rounded-full px-2 text-caption font-medium text-muted-foreground transition-colors hover:text-ink', className)}
      >
        {label}
        <ChevronDown aria-hidden weight="bold" className="h-3 w-3" />
      </AriaButton>
      <Dropdown.Popover placement="bottom end" className="w-56">
        <Dropdown.Menu aria-label="Filter">
          {sections.map((s, i) => (
            <Fragment key={s.title}>
              {i > 0 && <Dropdown.Separator />}
              <Dropdown.Section selectionMode="single" disallowEmptySelection selectedKeys={[s.value]} onSelectionChange={(keys) => s.onChange(String([...keys][0]))}>
                <Dropdown.SectionHeader className="px-4 pb-1 pt-2 text-caption text-muted-foreground">{s.title}</Dropdown.SectionHeader>
                {s.options.map((o) => (
                  <Dropdown.Item key={o.id} id={o.id} label={o.label} />
                ))}
              </Dropdown.Section>
            </Fragment>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown.Root>
  )
}
