import Image from 'next/image'
import { ArrowRight } from 'lucide-react'
import { EchoLoader } from '@/components/ui/echo-loader'
import { siteLinks } from '@/config/site'
import { waveform } from './content'

const WAVE_BOX_HEIGHT = 340

export function Hero() {
  return (
    <section
      id="top"
      className="rings flex flex-1 flex-col overflow-hidden bg-accent text-white [--rings-at:50%_80%] md:[--rings-at:50%_75%]"
    >
      <div aria-hidden="true" className="h-[78px] md:h-[84px]" />

      <div className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col px-4 [--pw:min(120vw,700px,calc((100dvh-260px)/0.98))] sm:px-8 md:grid md:min-h-[480px] md:[--pw:min(700px,92vw,calc(100dvh-190px))]">
        <div className="rise relative z-[2] order-1 grid grid-cols-[1fr_auto] items-end gap-x-3 gap-y-2 pt-2 [--i:3] md:order-none md:flex md:max-w-[320px] md:flex-col md:items-start md:gap-3.5 md:self-end md:justify-self-start md:pt-0 md:pb-12 md:[grid-area:1/1]">
          <p className="m-0 font-heading text-[17px] leading-[1.15] font-semibold uppercase md:text-[22px]">
            Move your Spotify library
            <br />
            to a new account.
          </p>
          <span className="font-display text-[58px] leading-[0.85] md:text-[72px] md:leading-[0.9]">
            FREE.
          </span>
          <span className="col-span-2 text-xs opacity-90 md:text-[13px] md:opacity-100">
            Open source · No passwords stored
          </span>
        </div>

        <div className="relative order-2 mt-1.5 min-h-[calc(var(--pw)*0.983)] flex-1 md:contents">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[calc(var(--pw)*0.317)] flex h-[calc(var(--pw)*0.533)] max-h-[340px] items-center justify-between md:static md:mb-[calc(var(--pw)*0.543-170px)] md:h-[340px] md:self-end md:[grid-area:1/1]"
          >
            {waveform.map((bar, index) => (
              <span
                key={index}
                className="w-[3px] rounded-[4px] bg-white md:w-1"
                style={{
                  height: `${(bar.height / WAVE_BOX_HEIGHT) * 100}%`,
                  opacity: bar.opacity,
                }}
              />
            ))}
          </div>

          <h1 className="rise absolute inset-x-0 bottom-[calc(var(--pw)*0.733)] m-0 text-center font-display text-[calc(var(--pw)*0.275)] leading-[0.9] font-normal tracking-[0.01em] uppercase md:static md:mb-[calc(var(--pw)*0.497)] md:self-end md:text-[clamp(140px,min(25vw,calc(var(--pw)*0.514)),360px)] md:[grid-area:1/1]">
            Echo
          </h1>

          <Image
            src="/hero.webp"
            alt="Woman with curly hair wearing silver headphones"
            width={1448}
            height={1086}
            loading="eager"
            fetchPriority="high"
            quality={90}
            sizes="(max-width: 767px) 120vw, 700px"
            className="rise absolute bottom-0 left-1/2 z-[1] block h-auto w-[var(--pw)] max-w-none -translate-x-1/2 [--i:2] md:relative md:bottom-auto md:left-auto md:w-[var(--pw)] md:translate-x-0 md:self-end md:justify-self-center md:[grid-area:1/1]"
          />

          <div className="rise absolute inset-x-0 bottom-[18px] z-[2] [--i:4] md:relative md:inset-auto md:self-end md:justify-self-end md:pb-14 md:[grid-area:1/1]">
            <a
              href={siteLinks.login}
              className="glass nudge press flex w-full items-center gap-3 rounded-full py-2 pr-[18px] pl-2 text-white md:w-auto md:gap-3.5 md:py-2.5 md:pr-[22px] md:pl-2.5"
            >
              <span className="flex size-11 flex-none items-center justify-center rounded-full bg-white text-accent md:size-12">
                <EchoLoader height={20} barWidth={3} gap={2} />
              </span>
              <span className="flex flex-col leading-[1.2]">
                <span className="font-heading text-base font-semibold tracking-[0.05em] uppercase md:text-lg">
                  Log in with Spotify
                </span>
                <span className="text-[11px] opacity-85 md:text-xs">
                  Quick and secure. Nothing stored.
                </span>
              </span>
              <ArrowRight
                aria-hidden="true"
                className="nudge-arrow ml-auto size-5 flex-none"
                strokeWidth={2.2}
              />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
