import { Faq } from '@/features/landing/faq'
import { FinalCta } from '@/features/landing/final-cta'
import { Hero } from '@/features/landing/hero'
import { HowItWorks } from '@/features/landing/how-it-works'
import { SiteFooter } from '@/features/landing/site-footer'
import { SiteHeader } from '@/features/landing/site-header'
import { Ticker } from '@/features/landing/ticker'
import { WatchItMove } from '@/features/landing/watch-it-move'
import { WhatMoves } from '@/features/landing/what-moves'

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <div className="flex min-h-dvh flex-col">
          <Hero />
          <Ticker />
        </div>
        <HowItWorks />
        <WhatMoves />
        <WatchItMove />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  )
}
