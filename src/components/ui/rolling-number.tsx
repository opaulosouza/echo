'use client'

import { useEffect, useState } from 'react'
import { cn } from './cn'

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

interface RollingNumberProps {
  value: string
  startFromZero?: boolean
  delayMs?: number
  className?: string
}

export function RollingNumber({
  value,
  startFromZero = false,
  delayMs = 0,
  className,
}: RollingNumberProps) {
  const [armed, setArmed] = useState(!startFromZero)

  useEffect(() => {
    if (armed) return
    const timer = window.setTimeout(() => setArmed(true), 60 + delayMs)
    return () => window.clearTimeout(timer)
  }, [armed, delayMs])

  const shown = armed ? value : value.replace(/\d/g, '0')
  const characters = [...shown]

  return (
    <span aria-hidden="true" className={cn('roll', className)}>
      {characters.map((character, index) => {
        const key = characters.length - index
        if (!/\d/.test(character)) {
          return (
            <span key={key} className="roll-symbol">
              {character}
            </span>
          )
        }
        return (
          <span key={key} className="roll-column">
            <span
              className="roll-reel"
              style={{ transform: `translateY(-${Number(character) * 10}%)` }}
            >
              {DIGITS.map((digit) => (
                <span key={digit}>{digit}</span>
              ))}
            </span>
          </span>
        )
      })}
    </span>
  )
}
