'use client'

import { useId, useState } from 'react'
import { Plus } from 'lucide-react'
import { cn } from '@/components/ui/cn'
import { Reveal } from '@/components/ui/reveal'
import { faqs } from './content'

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-4 bg-raised text-white">
      <div className="mx-auto flex max-w-[1320px] flex-wrap gap-12 px-5 py-24 sm:px-8">
        <Reveal
          as="h2"
          className="m-0 flex-[1_1_320px] font-display text-[clamp(56px,7vw,96px)] leading-[0.92] font-normal uppercase"
        >
          Got
          <br />
          <span className="text-accent">questions?</span>
        </Reveal>
        <Reveal
          index={1}
          className="flex min-w-0 flex-[2_1_560px] flex-col border-t-2 border-white"
        >
          {faqs.map((faq) => (
            <FaqItem key={faq.question} question={faq.question} answer={faq.answer} />
          ))}
        </Reveal>
      </div>
    </section>
  )
}

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className="border-b border-[#2E2E2E] py-[22px]">
      <h3 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((value) => !value)}
          className="flex w-full cursor-pointer items-center justify-between gap-4 text-left font-heading text-[22px] font-semibold uppercase"
        >
          {question}
          <Plus
            aria-hidden="true"
            className={cn(
              'size-6 flex-none text-accent transition-transform duration-300 ease-(--ease-out) motion-reduce:transition-none',
              open && 'rotate-45',
            )}
            strokeWidth={2.4}
          />
        </button>
      </h3>
      <div
        id={id}
        role="region"
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-[400ms] ease-(--ease-out) motion-reduce:transition-none',
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden" inert={!open}>
          <p className="m-0 max-w-[640px] pt-3 text-[15px] leading-[1.65] text-soft">{answer}</p>
        </div>
      </div>
    </div>
  )
}
