'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { cn } from './cn'

interface SegmentedProps<Value extends string> {
  label: string
  value: Value
  options: ReadonlyArray<{ value: Value; label: string }>
  onChange: (value: Value) => void
}

export function Segmented<Value extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedProps<Value>) {
  const refs = useRef(new Map<string, HTMLButtonElement>())
  const [pill, setPill] = useState<{ x: number; width: number } | null>(null)

  useLayoutEffect(() => {
    const measure = () => {
      const element = refs.current.get(value)
      if (element) setPill({ x: element.offsetLeft, width: element.offsetWidth })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [value])

  return (
    <div role="group" aria-label={label} className="relative flex gap-1.5 text-sm">
      {pill && (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 rounded-full bg-white transition-[transform,width] duration-[400ms] ease-(--ease-out) motion-reduce:transition-none"
          style={{ transform: `translateX(${pill.x}px)`, width: pill.width }}
        />
      )}
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            ref={(element) => {
              if (element) refs.current.set(option.value, element)
              else refs.current.delete(option.value)
            }}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'press relative cursor-pointer rounded-full border px-4 py-2 transition-colors duration-300',
              active
                ? 'border-transparent font-semibold text-[#121212]'
                : 'border-line-strong text-white',
              active && !pill && 'bg-white',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
