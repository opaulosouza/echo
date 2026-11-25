import { Reveal } from '@/components/ui/reveal'
import { steps } from './content'
import { SectionHeading } from './section-heading'

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-4 bg-raised text-white">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-12 px-5 py-24 sm:px-8">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading>
            Three steps.
            <br />
            <span className="text-accent">Zero copy and paste.</span>
          </SectionHeading>
          <p className="m-0 max-w-[360px] text-base leading-[1.6] text-soft">
            Connect both accounts, pick what to bring, and watch it move. Your old account stays
            exactly as it is.
          </p>
        </Reveal>
        <ol className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(280px,1fr))] border-t-2 border-white p-0">
          {steps.map((step, index) => (
            <Reveal
              as="li"
              key={step.number}
              index={index + 1}
              className="flex flex-col gap-3 pt-8 pr-7 pb-2"
            >
              <span
                className="font-display text-[64px] leading-none text-accent"
                aria-hidden="true"
              >
                {step.number}
              </span>
              <h3 className="m-0 font-heading text-[26px] font-semibold uppercase">{step.title}</h3>
              <p className="m-0 text-[15px] leading-[1.65] text-soft">{step.text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
