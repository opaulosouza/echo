'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cn } from './cn'

export interface GlassNavLink {
  id: string
  label: string
}

interface Pill {
  x: number
  width: number
}

export function GlassNav({ links, label }: { links: readonly GlassNavLink[]; label: string }) {
  const [activeId, setActiveId] = useState(links[0]?.id ?? '')
  const [pill, setPill] = useState<Pill | null>(null)
  const linkRefs = useRef(new Map<string, HTMLAnchorElement>())

  const measure = useCallback(() => {
    const element = linkRefs.current.get(activeId)
    if (element) setPill({ x: element.offsetLeft, width: element.offsetWidth })
  }, [activeId])

  useLayoutEffect(() => {
    measure()
  }, [measure])

  useEffect(() => {
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [measure])

  useEffect(() => {
    const sections = links
      .map((link) => document.getElementById(link.id))
      .filter((section): section is HTMLElement => section !== null)
    const visible = new Map<string, number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target.id, entry.intersectionRatio)
        let best = ''
        let bestRatio = 0
        for (const link of links) {
          const ratio = visible.get(link.id) ?? 0
          if (ratio > bestRatio) {
            best = link.id
            bestRatio = ratio
          }
        }
        if (bestRatio > 0) setActiveId(best)
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.01, 0.5, 1] },
    )
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [links])

  return (
    <nav
      aria-label={label}
      className="glass relative flex flex-nowrap gap-0.5 rounded-full p-[5px] text-[13px] font-medium sm:gap-1 sm:text-sm"
    >
      {pill && (
        <span
          aria-hidden="true"
          className="absolute top-[5px] bottom-[5px] left-0 rounded-full bg-white/95 shadow-[0_2px_8px_rgba(0,0,0,0.12)] transition-[transform,width] duration-500 ease-(--ease-out) motion-reduce:transition-none"
          style={{ transform: `translateX(${pill.x}px)`, width: pill.width }}
        />
      )}
      {links.map((link) => {
        const active = link.id === activeId
        return (
          <a
            key={link.id}
            ref={(element) => {
              if (element) linkRefs.current.set(link.id, element)
              else linkRefs.current.delete(link.id)
            }}
            href={`#${link.id}`}
            aria-current={active ? 'location' : undefined}
            onClick={() => setActiveId(link.id)}
            className={cn(
              'relative rounded-full px-3 py-[9px] whitespace-nowrap transition-colors duration-300 sm:px-[18px]',
              active ? 'text-ink' : 'text-white',
              active && !pill && 'bg-white/95 shadow-[0_2px_8px_rgba(0,0,0,0.12)]',
            )}
          >
            {link.label}
          </a>
        )
      })}
    </nav>
  )
}
