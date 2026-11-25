'use client'

import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { cn } from './cn'
import type { GlassNavLink } from './glass-nav'
import { setScrollLocked } from './smooth-scroll'

interface MobileMenuProps {
  links: readonly GlassNavLink[]
  activeId: string
  onSelect: (id: string) => void
  cta: { label: string; href: string }
}

export function MobileMenu({ links, activeId, onSelect, cta }: MobileMenuProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const firstLinkRef = useRef<HTMLAnchorElement>(null)
  const wasOpen = useRef(false)

  useEffect(() => {
    setScrollLocked(open)
    if (open) {
      firstLinkRef.current?.focus({ preventScroll: true })
    } else if (wasOpen.current) {
      buttonRef.current?.focus({ preventScroll: true })
    }
    wasOpen.current = open
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const onResize = () => {
      if (window.matchMedia('(min-width: 768px)').matches) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
      setScrollLocked(false)
    }
  }, [open])

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="glass press pointer-events-auto inline-flex h-11 cursor-pointer items-center gap-2.5 rounded-full pr-[18px] pl-3.5 text-sm font-semibold text-white"
      >
        <span aria-hidden="true" className="relative h-3 w-[18px]">
          <span
            className={cn(
              'absolute inset-x-0 h-0.5 rounded-full bg-current transition-[top,rotate] duration-[400ms] ease-(--ease-out)',
              open ? 'top-[5px] rotate-45' : 'top-px',
            )}
          />
          <span
            className={cn(
              'absolute inset-x-0 h-0.5 rounded-full bg-current transition-[top,rotate] duration-[400ms] ease-(--ease-out)',
              open ? 'top-[5px] -rotate-45' : 'top-[9px]',
            )}
          />
        </span>
        <span>{open ? 'Close' : 'Menu'}</span>
      </button>

      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={cn(
          'fixed inset-0 -z-10 bg-black/25 transition-opacity duration-300 ease-(--ease-out)',
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      <nav
        id={panelId}
        aria-label="Sections"
        inert={!open}
        className={cn(
          'glass absolute top-[72px] right-3 left-3 origin-top-right rounded-[28px] p-2.5 transition-[scale,translate,opacity] duration-[450ms] ease-(--ease-out) motion-reduce:transition-opacity',
          open
            ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none -translate-y-2 scale-[0.92] opacity-0',
        )}
      >
        {links.map((link, index) => {
          const active = link.id === activeId
          return (
            <a
              key={link.id}
              ref={index === 0 ? firstLinkRef : undefined}
              href={`#${link.id}`}
              aria-current={active ? 'location' : undefined}
              onClick={() => {
                onSelect(link.id)
                setOpen(false)
              }}
              style={{ transitionDelay: open ? `${index * 50}ms` : '0ms' } as CSSProperties}
              className={cn(
                'flex items-center rounded-[20px] px-[18px] py-3.5 font-heading text-[26px] leading-none font-semibold tracking-[0.02em] uppercase transition-[translate,opacity,background-color,color] duration-[450ms] ease-(--ease-out) motion-reduce:transition-opacity',
                open ? 'translate-y-0 opacity-100' : 'translate-y-2.5 opacity-0',
                active ? 'bg-white/95 text-ink' : 'text-white',
              )}
            >
              {link.label}
            </a>
          )
        })}
        <Link
          href={cta.href}
          className="press mt-2 flex h-[54px] items-center justify-center rounded-full bg-white text-base font-semibold text-ink"
        >
          {cta.label}
          <ArrowRight aria-hidden="true" className="nudge-arrow size-[18px]" strokeWidth={2.2} />
        </Link>
      </nav>
    </>
  )
}
