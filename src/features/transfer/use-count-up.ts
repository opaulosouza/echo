'use client'

import { useEffect, useState } from 'react'
import { useReducedMotion } from './use-reduced-motion'

export function useCountUp(target: number | null, durationMs = 1100): number {
  const reducedMotion = useReducedMotion()
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (target === null || reducedMotion) return
    let frame = 0
    const start = performance.now()
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs)
      setValue(Math.round(target * (1 - Math.pow(1 - progress, 4))))
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, durationMs, reducedMotion])

  if (target === null) return 0
  return reducedMotion ? target : value
}
