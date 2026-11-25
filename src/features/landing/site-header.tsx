import Link from 'next/link'
import { BrandLogo } from '@/components/ui/brand-logo'
import { ButtonLink } from '@/components/ui/button'
import { GlassNav } from '@/components/ui/glass-nav'
import { siteLinks } from '@/config/site'
import { navLinks } from './content'

export function SiteHeader() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 text-white">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 pt-[18px] sm:px-8">
        <Link
          href="/"
          aria-label="Echo home"
          className="press pointer-events-auto flex items-center"
        >
          <BrandLogo height={44} className="drop-shadow-[0_2px_10px_rgba(0,0,0,0.18)]" />
        </Link>
        <div className="pointer-events-auto order-3 w-full sm:order-none sm:w-auto">
          <GlassNav links={navLinks} label="Sections" />
        </div>
        <ButtonLink
          href={siteLinks.app}
          variant="light"
          size="sm"
          className="lift pointer-events-auto px-[22px] py-3 shadow-[0_10px_28px_rgba(0,0,0,0.14)]"
        >
          Get started
        </ButtonLink>
      </div>
    </header>
  )
}
