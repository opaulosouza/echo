import Image from 'next/image'
import Link from 'next/link'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { cn } from '@/components/ui/cn'
import type { AccountView } from '@/shared/contracts'

interface AppHeaderProps {
  step: string
  tone: 'red' | 'dark'
  source: AccountView | null
  destination: AccountView | null
  action: { label: string; onClick: () => void; disabled?: boolean } | null
  linkHome?: boolean
}

export function AppHeader({
  step,
  tone,
  source,
  destination,
  action,
  linkHome = true,
}: AppHeaderProps) {
  const ring = tone === 'red' ? 'border-accent' : 'border-canvas'
  const logo = (
    <Image src="/logo.png" alt="Echo" width={58} height={58} className="block h-auto w-[58px]" />
  )
  return (
    <header className="mx-auto flex w-full max-w-[1320px] items-center justify-between gap-4 px-5 py-[22px] sm:px-8">
      {linkHome ? (
        <Link href="/" className="press flex items-center" aria-label="Echo home">
          {logo}
        </Link>
      ) : (
        <span className="flex items-center">{logo}</span>
      )}
      <span
        className={cn(
          'hidden font-heading text-[15px] tracking-[0.1em] uppercase sm:inline',
          tone === 'dark' && 'text-muted',
        )}
      >
        {step}
      </span>
      <div className="flex items-center gap-3">
        <span className="flex items-center">
          {source && (
            <Avatar
              name={source.displayName}
              imageUrl={source.imageUrl}
              size={38}
              className={cn('border-2 grayscale-[0.6]', ring)}
            />
          )}
          {destination && (
            <Avatar
              key={destination.id}
              name={destination.displayName}
              imageUrl={destination.imageUrl}
              size={38}
              className={cn('pop -ml-3 border-2', ring)}
            />
          )}
        </span>
        {action && (
          <Button
            variant={tone === 'red' ? 'shade' : 'outlineDark'}
            size="sm"
            onClick={action.onClick}
            disabled={action.disabled}
          >
            {action.label}
          </Button>
        )}
      </div>
    </header>
  )
}
