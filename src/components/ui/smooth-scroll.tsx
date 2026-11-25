'use client'

import { useEffect } from 'react'
import Lenis from 'lenis'

export const HEADER_OFFSET = 96

let instance: Lenis | null = null

export function scrollToTop(options: { immediate?: boolean } = {}) {
  if (instance) instance.scrollTo(0, { immediate: options.immediate, duration: 1.4 })
  else window.scrollTo({ top: 0, behavior: options.immediate ? 'instant' : 'smooth' })
}

export function setScrollLocked(locked: boolean) {
  if (!instance) {
    document.documentElement.style.overflow = locked ? 'hidden' : ''
    return
  }
  if (locked) instance.stop()
  else instance.start()
}

export function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 1,
      autoRaf: true,
      anchors: { offset: -HEADER_OFFSET, duration: 1.4 },
    })
    instance = lenis
    return () => {
      lenis.destroy()
      instance = null
    }
  }, [])
  return null
}
