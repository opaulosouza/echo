import Image from 'next/image'
import { cn } from './cn'

interface AvatarProps {
  name: string
  imageUrl: string | null
  size: number
  className?: string
  decorative?: boolean
}

export function Avatar({ name, imageUrl, size, className, decorative = false }: AvatarProps) {
  const label = decorative ? '' : name
  if (imageUrl) {
    return (
      <Image
        src={imageUrl}
        alt={label}
        title={decorative ? undefined : name}
        width={size}
        height={size}
        unoptimized
        className={cn('block shrink-0 rounded-full object-cover', className)}
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <span
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : name}
      title={decorative ? undefined : name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-chip font-heading font-semibold text-white uppercase',
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
    >
      {name.slice(0, 1)}
    </span>
  )
}
