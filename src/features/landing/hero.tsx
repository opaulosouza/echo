import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { ButtonLink } from '@/components/ui/button'
import { EchoLoader } from '@/components/ui/echo-loader'
import { GlassNav } from '@/components/ui/glass-nav'
import { siteLinks } from '@/config/site'
import { navLinks, waveform } from './content'

export function Hero() {
  return (
    <section id="top" className="rings overflow-hidden bg-accent text-white [--rings-at:50%_75%]">
      <div className="relative z-10 mx-auto max-w-[1320px] px-5 pt-[18px] sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/" aria-label="Echo home" className="press flex items-center">
            <Image
              src="/logo.png"
              alt="Echo"
              width={60}
              height={60}
              className="block h-auto w-[60px]"
            />
          </Link>
          <div className="order-3 w-full sm:order-none sm:w-auto">
            <GlassNav links={navLinks} label="Sections" />
          </div>
          <ButtonLink
            href={siteLinks.app}
            variant="light"
            size="sm"
            className="lift px-[22px] py-3"
          >
            Get started
          </ButtonLink>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1320px] px-5 sm:px-8 md:min-h-[680px]">
        <div
          aria-hidden="true"
          className="pointer-events-none mt-[-40px] flex h-[340px] items-center justify-between self-center [grid-area:1/1]"
        >
          {waveform.map((bar, index) => (
            <span
              key={index}
              className="w-[3px] rounded-[4px] bg-white sm:w-1"
              style={{ height: bar.height, opacity: bar.opacity }}
            />
          ))}
        </div>

        <h1 className="rise mt-2 self-start text-center font-display text-[clamp(140px,25vw,360px)] leading-[0.9] font-normal tracking-[0.01em] uppercase [grid-area:1/1]">
          Echo
        </h1>

        <Image
          src="/hero.webp"
          alt="Woman with curly hair wearing silver headphones"
          width={1448}
          height={1086}
          loading="eager"
          fetchPriority="high"
          sizes="(max-width: 760px) 92vw, 700px"
          className="rise relative z-[1] mt-[clamp(96px,16vw,190px)] block h-auto w-[min(700px,92vw)] self-end justify-self-center [--i:2] [grid-area:1/1] md:mt-0"
        />

        <div className="rise relative z-[2] flex max-w-[320px] flex-col gap-3.5 self-end justify-self-start py-8 [--i:3] md:pb-12 md:[grid-area:1/1]">
          <p className="m-0 font-heading text-[22px] leading-[1.15] font-semibold uppercase">
            Move your Spotify library
            <br />
            to a new account.
          </p>
          <span className="font-display text-[72px] leading-[0.9]">FREE.</span>
          <span className="text-[13px]">Open source · No passwords stored</span>
        </div>

        <div className="rise relative z-[2] self-end justify-self-start pb-10 [--i:4] md:justify-self-end md:pb-14 md:[grid-area:1/1]">
          <a
            href={siteLinks.login}
            className="glass nudge press flex items-center gap-3.5 rounded-full py-2.5 pr-[22px] pl-2.5 text-white"
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-white text-accent">
              <EchoLoader height={20} barWidth={3} gap={2} />
            </span>
            <span className="flex flex-col leading-[1.2]">
              <span className="font-heading text-lg font-semibold tracking-[0.05em] uppercase">
                Log in with Spotify
              </span>
              <span className="text-xs opacity-85">Quick and secure. Nothing stored.</span>
            </span>
            <ArrowRight aria-hidden="true" className="nudge-arrow size-5" strokeWidth={2.2} />
          </a>
        </div>
      </div>
    </section>
  )
}
