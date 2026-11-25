import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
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

function classes(variant: ButtonVariant, size: ButtonSize, className?: string) {
  return cn(
    'press inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-full font-semibold whitespace-nowrap select-none',
    'disabled:cursor-not-allowed aria-disabled:cursor-not-allowed',
    variants[variant],
    sizes[size],
    className,
  )
}

interface StyleProps {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  children: ReactNode
}

export function Button({
  variant = 'light',
  size = 'md',
  className,
  type = 'button',
  ...props
}: StyleProps & ComponentProps<'button'>) {
  return <button type={type} className={classes(variant, size, className)} {...props} />
}

export function ButtonLink({
  variant = 'light',
  size = 'md',
  className,
  ...props
}: StyleProps & ComponentProps<typeof Link>) {
  return <Link className={classes(variant, size, className)} {...props} />
}

export function ButtonAnchor({
  variant = 'light',
  size = 'md',
  className,
  ...props
}: StyleProps & ComponentProps<'a'>) {
  return <a className={classes(variant, size, className)} {...props} />
}
