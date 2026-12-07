import type { NextConfig } from 'next'
import bundleAnalyzer from '@next/bundle-analyzer'

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
})

const IMMUTABLE = 'public, max-age=31536000, immutable'

const nextConfig: NextConfig = {
  images: {
    // Vercel's image optimizer is never used: its free tier ran out on
    // 2026-12-07. lib/imageLoader.ts serves pre-built copies of the static
    // photos, and Firebase photos choose between their own original and
    // thumbnail (lib/photoLoader.ts). deviceSizes must match WIDTHS in
    // scripts/resize-static-images.mjs.
    loader: 'custom',
    loaderFile: './lib/imageLoader.ts',
    deviceSizes: [640, 1080, 1600, 2400],
    imageSizes: [256],
  },
  async headers() {
    return [
      {
        source: '/images/:path*',
        headers: [{ key: 'Cache-Control', value: IMMUTABLE }],
      },
    ]
  },
}

export default withBundleAnalyzer(nextConfig)
