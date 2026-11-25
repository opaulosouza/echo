import { Marquee } from '@/components/ui/marquee'
import { ticker } from './content'

export function Ticker() {
  return (
    <div className="bg-black py-5 whitespace-nowrap md:py-[26px]">
      <Marquee durationSeconds={40}>
        <div className="flex items-center gap-[22px] pr-[22px] font-heading text-[30px] font-bold text-accent uppercase">
          {ticker.map((word, index) => (
            <span key={index} className="inline-flex items-center gap-[18px] md:gap-[22px]">
              <span className="text-white">✦</span>
              {word}
            </span>
          ))}
        </div>
      </Marquee>
    </div>
  )
}
