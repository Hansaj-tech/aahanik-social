import { clsx, type ClassValue } from 'clsx'
import { cx } from '@/utils/cx'

/** clsx + tailwind-merge, configured for this app's type scale (see utils/cx.ts). */
export function cn(...inputs: ClassValue[]) {
  return cx(clsx(inputs))
}
