import { Cinzel_Decorative } from 'next/font/google'
import { prepareTourRefresh } from './tour-refresh'
import './globals.css'

const cinzel = Cinzel_Decorative({
  subsets: ['latin'], weight: ['700', '900'], variable: '--cinzel'
})

export const metadata = {
  title: 'Srividya Sripathi | Cloud & Full-Stack Development',
  description: 'Explore the portfolio of Jnana Nagavalli Siva Srividya Sripathi, aspiring cloud engineer and full-stack developer.'
}

export default function Layout({ children }) {
  return <html lang="en" className={cinzel.variable} suppressHydrationWarning>
    <body className="overflow-x-hidden bg-[#060912] text-[#ffedc8]">
      <script dangerouslySetInnerHTML={{__html:prepareTourRefresh}} />
      <div className="tour-restoring" role="status">
        <span className="tour-restoring-art" aria-hidden="true" />
        <span>Restoring your place in the castle…</span>
      </div>
      {children}
    </body>
  </html>
}
