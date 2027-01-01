'use client'

import { DarkModeIcon } from '@/components/icons'
import { useThemePref } from '@/components/theme-toggle'

/** Switches between light and dark: the moon in light mode, the sun in dark. Going back to the
 * device's own look follows the device again, as it does before anyone taps this. */
export function ThemeButton() {
  const [, choose] = useThemePref()
  const toggle = () => {
    const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark'
    const device = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    choose(next === device ? 'system' : next)
  }
  return (
    <button
      type="button"
      aria-label="Switch between light and dark"
      onClick={toggle}
      className="-mr-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition-[scale] duration-150 ease-[var(--ease-out)] active:scale-[0.96]"
    >
      <DarkModeIcon weight="fill" className="h-6 w-6 dark:hidden" />
      <DarkModeIcon className="hidden h-6 w-6 dark:block" />
    </button>
  )
}
