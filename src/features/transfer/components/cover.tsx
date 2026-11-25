import Image from 'next/image'
import { cn } from '@/components/ui/cn'
import { coverColor, coverLetter } from '../cover-art'

interface CoverProps {
  seed: string
  name: string
  imageUrl: string | null
  letterClassName: string
  className?: string
  sizes: string
}

export function Cover({ seed, name, imageUrl, letterClassName, className, sizes }: CoverProps) {
  return (
    <span
      className={cn('relative block overflow-hidden', className)}
      style={{ background: coverColor(seed) }}
    >
      {imageUrl ? (
        <Image src={imageUrl} alt="" fill sizes={sizes} unoptimized className="object-cover" />
      ) : (
        <span
          aria-hidden="true"
          className={cn('absolute font-display leading-none', letterClassName)}
        >
          {coverLetter(name)}
        </span>
      )}
    </span>
  )
}
