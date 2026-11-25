import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { cn } from './cn'

export type ButtonVariant = 'light' | 'ink' | 'outline' | 'outlineDark' | 'shade' | 'quiet'
export type ButtonSize = 'sm' | 'md' | 'lg'

const variants: Record<ButtonVariant, string> = {
  light: 'bg-white text-ink',
  ink: 'bg-ink text-white',
  outline: 'border-2 border-white text-white',
  outlineDark: 'border border-line-strong text-white',
  shade: 'bg-black/18 text-white',
  quiet: 'text-white',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'px-[18px] py-2.5 text-sm',
  md: 'px-6 py-3.5 text-[15px]',
  lg: 'px-7 py-4 text-base',
}

const arrowSizes: Record<ButtonSize, string> = {
  sm: 'size-4',
  md: 'size-[18px]',
  lg: 'size-5',
}

function classes(variant: ButtonVariant, size: ButtonSize, arrow: boolean, className?: string) {
  return cn(
    'press inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-full font-semibold whitespace-nowrap select-none',
    'disabled:cursor-not-allowed aria-disabled:cursor-not-allowed',
    arrow && 'nudge',
    variants[variant],
    sizes[size],
    className,
  )
}

function content(children: ReactNode, size: ButtonSize, arrow: boolean) {
  if (!arrow) return children
  return (
    <>
      {children}
      <ArrowRight
        aria-hidden="true"
        className={cn('nudge-arrow -mr-1 flex-none', arrowSizes[size])}
        strokeWidth={2.2}
      />
    </>
  )
}

interface StyleProps {
  variant?: ButtonVariant
  size?: ButtonSize
  arrow?: boolean
  className?: string
  children: ReactNode
}

export function Button({
  variant = 'light',
  size = 'md',
  arrow = false,
  className,
  type = 'button',
  children,
  ...props
}: StyleProps & ComponentProps<'button'>) {
  return (
    <button type={type} className={classes(variant, size, arrow, className)} {...props}>
      {content(children, size, arrow)}
    </button>
  )
}

export function ButtonLink({
  variant = 'light',
  size = 'md',
  arrow = false,
  className,
  children,
  ...props
}: StyleProps & ComponentProps<typeof Link>) {
  return (
    <Link className={classes(variant, size, arrow, className)} {...props}>
      {content(children, size, arrow)}
    </Link>
  )
}

export function ButtonAnchor({
  variant = 'light',
  size = 'md',
  arrow = false,
  className,
  children,
  ...props
}: StyleProps & ComponentProps<'a'>) {
  return (
    <a className={classes(variant, size, arrow, className)} {...props}>
      {content(children, size, arrow)}
    </a>
  )
}
