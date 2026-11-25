'use client'

import type { CSSProperties, ElementType, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { cn } from './cn'

interface RevealProps {
  as?: ElementType
  index?: number
  className?: string
  style?: CSSProperties
  children: ReactNode
}

export function Reveal({ as: Tag = 'div', index = 0, className, style, children }: RevealProps) {
  const ref = useRef<HTMLElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <Tag
      ref={ref}
      className={cn('reveal', visible && 'is-visible', className)}
      style={{ ...style, '--i': index } as CSSProperties}
    >
      {children}
    </Tag>
  )
}
