import { OLD_HOSTS, SITE } from './lib/site.mjs'

// Only Vercel's production build may appear in search results. Previews and other hosts say noindex.
const hidden = Boolean(process.env.NETLIFY) || (process.env.VERCEL_ENV !== undefined && process.env.VERCEL_ENV !== 'production')

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async redirects() {
    return OLD_HOSTS.map((host) => ({
      source: '/:path*',
      has: [{ type: 'host', value: host.replaceAll('.', '\\.') }],
      destination: `${SITE}/:path*`,
      permanent: true,
    }))
  },
  async headers() {
    return [
      // The full-screen model is the same content as /nba-model.
      { source: '/nba-model/index.html', headers: [{ key: 'Link', value: `<${SITE}/nba-model>; rel="canonical"` }] },
      ...(hidden ? [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }] : []),
    ]
  },
}

export default nextConfig
