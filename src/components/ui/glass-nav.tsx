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

interface GlassNavProps {
  links: readonly GlassNavLink[]
  label: string
  activeId: string
  onSelect: (id: string) => void
}

export function GlassNav({ links, label, activeId, onSelect }: GlassNavProps) {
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

  return (
    <nav
      aria-label={label}
      className="glass relative flex flex-nowrap gap-1 rounded-full p-[5px] text-sm font-medium"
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
            onClick={() => onSelect(link.id)}
            className={cn(
              'relative rounded-full px-[18px] py-[9px] whitespace-nowrap transition-colors duration-300',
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
