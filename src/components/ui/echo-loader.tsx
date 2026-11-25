import type { CSSProperties } from 'react'
import { cn } from './cn'

interface EchoLoaderProps {
  height: number
  barWidth: number
  gap: number
  className?: string
}

export function EchoLoader({ height, barWidth, gap, className }: EchoLoaderProps) {
  const style = {
    '--echo-height': `${height}px`,
    '--echo-bar': `${barWidth}px`,
    '--echo-gap': `${gap}px`,
  } as CSSProperties
  return (
    <span className={cn('echo', className)} style={style} aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
      <span />
      <span />
    </span>
  )
}
