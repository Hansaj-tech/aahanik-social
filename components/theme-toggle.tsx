'use client'

import { useEffect, useState } from 'react'

const KEY = 'aahanik-theme'
export type ThemePref = 'light' | 'dark' | 'system'

function apply(pref: ThemePref) {
  const dark = pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
}

/** Shared by the floating switch and the welcome intro's theme step. */
export function useThemePref() {
  const [pref, setPref] = useState<ThemePref>('system')

  useEffect(() => {
    const stored = (localStorage.getItem(KEY) as ThemePref | null) ?? 'system'
    setPref(stored)
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => { if (((localStorage.getItem(KEY) as ThemePref | null) ?? 'system') === 'system') apply('system') }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  function choose(next: ThemePref) {
    setPref(next)
    localStorage.setItem(KEY, next)
    apply(next)
  }

  return [pref, choose] as const
}

/** Mounted once, globally (app/layout.tsx). ThemeScript is the only thing that applies the
 * saved theme before paint, so if it never ran — e.g. a browser/host that strips inline
 * <head> scripts — the page would be stuck on light forever, with no page visit ever
 * correcting it, since useThemePref() only mounts on Settings/onboarding. This re-applies
 * the saved preference as soon as React mounts, on every page, closing that gap. */
export function ThemeSync() {
  useEffect(() => {
    apply((localStorage.getItem(KEY) as ThemePref | null) ?? 'system')
  }, [])
  return null
}

/** Applies the saved preference before paint, so there's never a flash of the wrong theme. */
export function ThemeScript() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `try{var p=localStorage.getItem('${KEY}')||'system';var d=p==='dark'||(p==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark')}catch(e){}`,
      }}
    />
  )
}
