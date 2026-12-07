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
    // photos, and Firebase photos choose from their own compressed variants
    // and original (lib/photoLoader.ts). Every width in VARIANT_WIDTHS
    // (util/photoVariants.ts) needs an entry here, or the srcset never offers
    // that copy. The static loader serves the next copy up for a width
    // scripts/resize-static-images.mjs doesn't make, like 1280.
    loader: 'custom',
    loaderFile: './lib/imageLoader.ts',
    deviceSizes: [640, 1080, 1280, 1600, 2400],
    imageSizes: [400],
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
