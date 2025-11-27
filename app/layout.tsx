import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Equine Oracle',
  description: 'Predict Winners with Machine Learning',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
