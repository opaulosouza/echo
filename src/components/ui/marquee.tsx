import type { CSSProperties, ReactNode } from 'react'
import { cn } from './cn'

interface MarqueeProps {
  durationSeconds: number
  className?: string
  trackClassName?: string
  style?: CSSProperties
  children: ReactNode
}

export function Marquee({
  durationSeconds,
  className,
  trackClassName,
  style,
  children,
}: MarqueeProps) {
  return (
    <div className={cn('overflow-hidden', className)} style={style} aria-hidden="true">
      <div
        className={cn('marquee flex w-max will-change-transform', trackClassName)}
        style={{ '--marquee-duration': `${durationSeconds}s` } as CSSProperties}
      >
        {children}
        {children}
      </div>
    </div>
  )
}
