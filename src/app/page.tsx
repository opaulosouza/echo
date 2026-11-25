import { Faq } from '@/features/landing/faq'
import { FinalCta } from '@/features/landing/final-cta'
import { Hero } from '@/features/landing/hero'
import { HowItWorks } from '@/features/landing/how-it-works'
import { SiteFooter } from '@/features/landing/site-footer'
import { Ticker } from '@/features/landing/ticker'
import { WatchItMove } from '@/features/landing/watch-it-move'
import { WhatMoves } from '@/features/landing/what-moves'

export default function HomePage() {
  return (
    <>
      <main>
        <Hero />
        <Ticker />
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
