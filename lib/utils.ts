import { clsx, type ClassValue } from 'clsx'
import { cx } from '@/utils/cx'

/** clsx + tailwind-merge, configured for this app's type scale (see utils/cx.ts). */
export function cn(...inputs: ClassValue[]) {
  return cx(clsx(inputs))
}

/** "A", "A and B", "A, B and C" — for listing a ગુણ's tagged people inline. */
export function joinNames(names: string[]): string {
  return new Intl.ListFormat('en', { style: 'long', type: 'conjunction' }).format(names)
}
