import Image from 'next/image'
import { cn } from './cn'

const LOGO_WIDTH = 1277
const LOGO_HEIGHT = 596

export function BrandLogo({ height, className }: { height: number; className?: string }) {
  const width = Math.round((height * LOGO_WIDTH) / LOGO_HEIGHT)
  return (
    <Image
      src="/logo.png"
      alt="Echo"
      width={width}
      height={height}
      quality={90}
      className={cn('block h-auto', className)}
      style={{ width, height: 'auto' }}
    />
  )
}
