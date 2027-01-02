import './style.css'
import './music.css'
export const metadata = {
  title: 'ANTAKSHRY • Your song. My move.',
  description: 'A two-player music card game',
  manifest: '/manifest.webmanifest',
  icons: { apple: '/apple.png', icon: '/192.png' },
}
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0A0A0C',
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
