/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // microphone: writing a ગુણ by speaking (components/compose-gun.tsx).
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' },
]

const nextConfig = {
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  experimental: {
    taint: true,
    // Keep visited pages for 3 minutes so going back to a tab is instant. Server actions that
    // change data call revalidatePath, which clears this.
    staleTimes: { dynamic: 180 },
    // Default is 1MB; a ગુણ's attached photo (lib/dal/uploads.ts caps it at 4MB) is sent to a
    // server action as multipart/form-data, which adds its own overhead on top of the file.
    // Stay under Vercel's own 4.5MB hard cap on a Function's request body (unconfigurable here —
    // raising it needs the platform's large-request-body opt-in), or this setting is moot.
    serverActions: { bodySizeLimit: '4.3mb' },
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // Firebase's sign-in helper is loaded in a frame by our own pages (see rewrites below).
      { source: '/__/auth/:path*', headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }] },
    ]
  },
  // Serves Firebase's sign-in pages from our own address. On firebaseapp.com they are a different
  // site, and phones can drop what they stored there: "missing initial state". Takes effect once
  // NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN is this app's own domain.
  async rewrites() {
    const helper = `https://${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? 'aahanik-social'}.firebaseapp.com`
    return [
      { source: '/__/auth/:path*', destination: `${helper}/__/auth/:path*` },
      { source: '/__/firebase/:path*', destination: `${helper}/__/firebase/:path*` },
    ]
  },
}

export default nextConfig
