'use client'

import { useRef, type MouseEvent, type PointerEvent, type TransitionEvent } from 'react'

/** Sideways movement before it counts as a swipe rather than a tap. */
const SLOP = 10
/** Phones keep the very edge of the screen for "go back". */
const EDGE = 24
/** A quick flick is enough, in pixels per millisecond. */
const FLICK = 0.5

/**
 * Swipe a row to the right to do something. While the finger is down the row follows it exactly;
 * letting go past about a third of the row, or with a flick, calls `onSwipe`, and the row slides
 * back either way. Everything is written straight to the elements, so nothing re-renders mid-swipe.
 *
 * Put `row` on the part that moves. Its parent gets `data-swipe` ("on", then "ready" once letting go
 * would count), for styling what shows behind. Touch only: a mouse has the tick box.
 */
export function useSwipe(onSwipe: () => void, enabled: boolean) {
  const row = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; from: number; dx: number; at: number; speed: number; on: boolean } | null>(null)
  const swiped = useRef(false)

  const mark = (state: 'on' | 'ready' | null) => {
    const box = row.current?.parentElement
    if (state) box?.setAttribute('data-swipe', state)
    else box?.removeAttribute('data-swipe')
  }
  const isReady = (dx: number) => dx > Math.min(120, row.current!.offsetWidth * 0.32)

  const release = (e: PointerEvent, cancelled: boolean) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (!d.on) return
    // The click, if there is one, comes straight after; a later one is a real press.
    setTimeout(() => (swiped.current = false), 50)
    const flicked = d.speed > FLICK && d.dx > SLOP * 3 && e.timeStamp - d.at < 80
    row.current!.style.transition = 'transform 260ms var(--ease-out)'
    row.current!.style.transform = 'translateX(0px)'
    if (!cancelled && (isReady(d.dx) || flicked)) {
      mark('ready')
      onSwipe()
    }
  }

  return {
    row,
    handlers: {
      onPointerDown: (e: PointerEvent) => {
        swiped.current = false
        if (!enabled || drag.current || e.pointerType === 'mouse' || !e.isPrimary || e.clientX < EDGE) return
        // Caught while still sliding back: carry on from where it is.
        const from = new DOMMatrix(getComputedStyle(row.current!).transform).m41
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from, dx: 0, at: e.timeStamp, speed: 0, on: false }
      },
      onPointerMove: (e: PointerEvent) => {
        const d = drag.current
        if (!d || d.id !== e.pointerId) return
        const moved = e.clientX - d.x
        if (!d.on) {
          if (Math.abs(moved) < SLOP && Math.abs(e.clientY - d.y) < SLOP) return
          if (moved < SLOP || Math.abs(e.clientY - d.y) > moved) {
            drag.current = null
            return
          }
          d.on = true
          swiped.current = true
          // Start from here, so the row doesn't jump by the distance it took to be sure.
          d.x = e.clientX
          d.at = e.timeStamp
          row.current!.setPointerCapture(e.pointerId)
          row.current!.style.transition = 'none'
          mark('on')
          return
        }
        const dx = Math.max(0, d.from + moved)
        const ms = e.timeStamp - d.at
        if (ms > 0) d.speed = d.speed * 0.4 + ((dx - d.dx) / ms) * 0.6
        d.dx = dx
        d.at = e.timeStamp
        row.current!.style.transform = `translateX(${dx}px)`
        mark(isReady(dx) ? 'ready' : 'on')
      },
      onPointerUp: (e: PointerEvent) => release(e, false),
      // The browser took over, e.g. for scrolling.
      onPointerCancel: (e: PointerEvent) => release(e, true),
      onTransitionEnd: (e: TransitionEvent) => {
        if (e.target !== row.current || e.propertyName !== 'transform' || drag.current?.on) return
        row.current!.style.transition = ''
        row.current!.style.transform = ''
        mark(null)
      },
      // A swipe that ends over a button must not press it as well.
      onClickCapture: (e: MouseEvent) => {
        if (!swiped.current) return
        swiped.current = false
        e.preventDefault()
        e.stopPropagation()
      },
    },
  }
}
