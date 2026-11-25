import { siteLinks } from '@/config/site'

export function SiteFooter() {
  return (
    <footer className="bg-black">
      <div className="mx-auto flex max-w-[1320px] flex-wrap justify-between gap-3 px-5 py-7 text-sm text-faint sm:px-8">
        <span>Echo is an independent open source project, not affiliated with Spotify.</span>
        <span>
          <a href={siteLinks.repository} className="text-quiet hover:text-white">
            GitHub
          </a>{' '}
          · Built by{' '}
          <a href={siteLinks.author} className="text-quiet hover:text-white">
            Paulo Souza
          </a>{' '}
          · MIT
        </span>
      </div>
    </footer>
  )
}
