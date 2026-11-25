'use client'

import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from './use-reduced-motion'

export function useAnimatedNumber(target: number, smoothingMs = 220): number {
  const reducedMotion = useReducedMotion()
  const [value, setValue] = useState(target)
  const valueRef = useRef(target)

  useEffect(() => {
    if (reducedMotion) return
    let frame = 0
    let last = performance.now()
    const step = (now: number) => {
      const elapsed = now - last
      last = now
      const current = valueRef.current
      const next = current + (target - current) * (1 - Math.exp(-elapsed / smoothingMs))
      const settled = Math.abs(target - next) < 0.0005
      valueRef.current = settled ? target : next
      setValue(valueRef.current)
      if (!settled) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, smoothingMs, reducedMotion])

  return reducedMotion ? target : value
}
