'use client'

import Link from 'next/link'
import { BrandLogo } from '@/components/ui/brand-logo'
import { ButtonLink } from '@/components/ui/button'
import { GlassNav } from '@/components/ui/glass-nav'
import { MobileMenu } from '@/components/ui/mobile-menu'
import { useActiveSection } from '@/components/ui/use-active-section'
import { siteLinks } from '@/config/site'
import { navLinks } from './content'

const sectionIds = navLinks.map((link) => link.id)

export function SiteHeader() {
  const [activeId, setActiveId] = useActiveSection(sectionIds)
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 text-white">
      <div className="relative mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-4 pt-3.5 sm:px-8 md:pt-[18px]">
        <Link
          href="/"
          aria-label="Echo home"
          className="press pointer-events-auto flex items-center"
        >
          <BrandLogo height={34} className="drop-shadow-[0_2px_10px_rgba(0,0,0,0.18)] md:hidden" />
          <BrandLogo
            height={44}
            className="hidden drop-shadow-[0_2px_10px_rgba(0,0,0,0.18)] md:block"
          />
        </Link>
        <div className="pointer-events-auto hidden md:block">
          <GlassNav links={navLinks} label="Sections" activeId={activeId} onSelect={setActiveId} />
        </div>
        <div className="hidden md:block">
          <ButtonLink
            arrow
            href={siteLinks.app}
            variant="light"
            size="sm"
            className="lift pointer-events-auto px-[22px] py-3 shadow-[0_10px_28px_rgba(0,0,0,0.14)]"
          >
            Get started
          </ButtonLink>
        </div>
        <div className="md:hidden">
          <MobileMenu
            links={navLinks}
            activeId={activeId}
            onSelect={setActiveId}
            cta={{ label: 'Get started', href: siteLinks.app }}
          />
        </div>
      </div>
    </header>
  )
}
