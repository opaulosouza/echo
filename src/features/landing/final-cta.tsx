import { ButtonLink } from '@/components/ui/button'
import { Reveal } from '@/components/ui/reveal'
import { siteLinks } from '@/config/site'

export function FinalCta() {
  return (
    <section id="start" className="rings bg-accent text-white [--rings-at:50%_120%]">
      <Reveal className="mx-auto flex max-w-[1320px] flex-col items-center gap-[26px] px-5 py-[110px] text-center sm:px-8">
        <h2 className="m-0 font-display text-[clamp(64px,10vw,150px)] leading-[0.9] font-normal uppercase">
          New account.
          <br />
          Same soundtrack.
        </h2>
        <ButtonLink arrow href={siteLinks.app} variant="light" size="lg" className="lift">
          Start transfer
        </ButtonLink>
      </Reveal>
    </section>
  )
}
