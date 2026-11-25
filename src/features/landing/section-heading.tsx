import type { ReactNode } from 'react'
import { cn } from '@/components/ui/cn'

export function SectionHeading({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <h2
      className={cn(
        'm-0 font-display text-[clamp(56px,8vw,104px)] leading-[0.92] font-normal uppercase',
        className,
      )}
    >
      {children}
    </h2>
  )
}
