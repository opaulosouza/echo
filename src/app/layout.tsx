import type { Metadata, Viewport } from 'next'
import { Anton, Oswald, Poppins } from 'next/font/google'
import { SmoothScroll } from '@/components/ui/smooth-scroll'
import './globals.css'

const anton = Anton({ variable: '--font-anton', weight: '400', subsets: ['latin'] })
const oswald = Oswald({
  variable: '--font-oswald',
  weight: ['500', '600', '700'],
  subsets: ['latin'],
})
const poppins = Poppins({
  variable: '--font-poppins',
  weight: ['400', '500', '600'],
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: { default: 'Echo · Move your Spotify library to a new account', template: '%s · Echo' },
  description:
    'Copy your playlists, liked songs, saved albums and followed artists to a new Spotify account. Free and open source. Nothing stored.',
}

export const viewport: Viewport = {
  themeColor: '#A80D15',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${anton.variable} ${oswald.variable} ${poppins.variable}`}>
      <body className="min-h-dvh">
        <SmoothScroll />
        {children}
      </body>
    </html>
  )
}
