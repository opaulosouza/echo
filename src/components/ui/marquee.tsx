'use client'

import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { cn } from './cn'

interface MarqueeProps {
  durationSeconds: number
  className?: string
  trackClassName?: string
  style?: CSSProperties
  children: ReactNode
}

const REDUCED_MOTION_SLOWDOWN = 1.6
const FLING_SETTLE_MS = 450
const MAX_FLING_SPEED = 4000

export function Marquee({
  durationSeconds,
  className,
  trackClassName,
  style,
  children,
}: MarqueeProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const motion = useRef({
    x: 0,
    velocity: 0,
    dragging: false,
    pointerId: -1,
    lastPointerX: 0,
    lastPointerTime: 0,
    dragVelocity: 0,
  })

  useEffect(() => {
    const track = trackRef.current
    const container = containerRef.current
    if (!track || !container) return
    const state = motion.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let half = track.scrollWidth / 2
    let frame = 0
    let last = performance.now()
    let visible = true

    const autoSpeed = () =>
      -(half / durationSeconds) / (reduced.matches ? REDUCED_MOTION_SLOWDOWN : 1)

    state.velocity = autoSpeed()

    const wrap = (value: number) => {
      if (half <= 0) return 0
      const wrapped = value % half
      return wrapped > 0 ? wrapped - half : wrapped
    }

    const render = () => {
      track.style.transform = `translate3d(${state.x}px, 0, 0)`
    }

    const tick = (now: number) => {
      const elapsed = Math.min(now - last, 64)
      last = now
      if (!state.dragging) {
        const target = autoSpeed()
        state.velocity += (target - state.velocity) * (1 - Math.exp(-elapsed / FLING_SETTLE_MS))
        state.x = wrap(state.x + (state.velocity * elapsed) / 1000)
        render()
      }
      frame = requestAnimationFrame(tick)
    }

    const start = () => {
      if (frame || !visible || document.hidden) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }

    const resize = new ResizeObserver(() => {
      half = track.scrollWidth / 2
      state.x = wrap(state.x)
      render()
    })
    resize.observe(track)

    const intersection = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting)
      if (visible) start()
      else stop()
    })
    intersection.observe(container)

    const onVisibility = () => (document.hidden ? stop() : start())
    document.addEventListener('visibilitychange', onVisibility)

    start()
    return () => {
      stop()
      resize.disconnect()
      intersection.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [durationSeconds])

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const state = motion.current
    state.dragging = true
    state.pointerId = event.pointerId
    state.lastPointerX = event.clientX
    state.lastPointerTime = performance.now()
    state.dragVelocity = 0
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = motion.current
    if (!state.dragging || event.pointerId !== state.pointerId) return
    const now = performance.now()
    const deltaX = event.clientX - state.lastPointerX
    const deltaTime = Math.max(now - state.lastPointerTime, 1)
    state.x += deltaX
    state.dragVelocity = state.dragVelocity * 0.6 + (deltaX / deltaTime) * 1000 * 0.4
    state.lastPointerX = event.clientX
    state.lastPointerTime = now
    const track = trackRef.current
    if (track) track.style.transform = `translate3d(${state.x}px, 0, 0)`
  }

  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = motion.current
    if (event.pointerId !== state.pointerId) return
    state.dragging = false
    state.pointerId = -1
    const idle = performance.now() - state.lastPointerTime > 80
    const fling = idle ? 0 : state.dragVelocity
    state.velocity = Math.max(-MAX_FLING_SPEED, Math.min(MAX_FLING_SPEED, fling))
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        'cursor-grab touch-pan-y overflow-hidden select-none active:cursor-grabbing',
        className,
      )}
      style={style}
      aria-hidden="true"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onDragStart={(event) => event.preventDefault()}
    >
      <div ref={trackRef} className={cn('flex w-max will-change-transform', trackClassName)}>
        {children}
        {children}
      </div>
    </div>
  )
}
