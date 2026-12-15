'use client'

import { useEffect } from 'react'

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html>
      <body>
        <div style={{ display: 'flex', minHeight: '100dvh', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, textAlign: 'center', fontFamily: 'sans-serif' }}>
          <h1 style={{ fontSize: 20, fontWeight: 700 }}>Something went wrong</h1>
          <p style={{ color: '#71717a' }}>Give it another try.</p>
          <button
            onClick={reset}
            style={{ height: 44, padding: '0 20px', borderRadius: 9999, background: '#b91c1c', color: 'white', fontWeight: 500, border: 'none' }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
