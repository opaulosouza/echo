import { Reveal } from '@/components/ui/reveal'
import { features } from './content'
import { SectionHeading } from './section-heading'

export function WhatMoves() {
  return (
    <section id="what" className="scroll-mt-4 bg-canvas">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-12 px-5 py-24 sm:px-8">
        <Reveal>
          <SectionHeading>
            Your whole library.
            <br />
            <span className="text-accent">Same order.</span>
          </SectionHeading>
        </Reveal>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
          {features.map((feature, index) => (
            <Reveal
              key={feature.title}
              index={index}
              className="flex min-h-[230px] flex-col gap-3.5 rounded-3xl bg-card p-7"
            >
              <span className="inline-flex size-[52px] items-center justify-center rounded-full bg-accent">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={feature.icon} />
                </svg>
              </span>
              <h3 className="m-0 font-heading text-[26px] font-semibold uppercase">
                {feature.title}
              </h3>
              <p className="m-0 text-[15px] leading-[1.6] text-soft">{feature.text}</p>
            </Reveal>
          ))}
        </div>
        <p className="m-0 max-w-[780px] text-sm leading-[1.6] text-faint">
          Playlists made by other people are followed on the new account rather than copied, because
          Spotify only shares the tracks of playlists you own or collaborate on. Local files
          can&apos;t be transferred.
        </p>
      </div>
    </section>
  )
}
