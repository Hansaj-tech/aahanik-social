'use client'

import { useState } from 'react'
import Link from 'next/link'

/**
 * For links inside lists. A normal Link fetches ahead as soon as it is on screen, so a feed of
 * twenty posts makes dozens of requests nobody asked for. This one waits for a finger or a pointer.
 */
export function TapLink(props: React.ComponentProps<typeof Link>) {
  const [near, setNear] = useState(false)
  const warm = () => setNear(true)
  return <Link {...props} prefetch={near ? null : false} onTouchStart={warm} onMouseEnter={warm} onFocus={warm} />
}
