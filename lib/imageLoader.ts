import type { ImageLoaderProps } from 'next/image'
import staticImageSizes from './staticImageSizes.json'

// The site-wide next/image loader (next.config.ts `loaderFile`). It never
// sends a request to Vercel's image optimizer, whose free tier ran out on
// 2026-12-07. Static photos get the smallest copy at least as wide as the
// request, from the files scripts/resize-static-images.mjs writes to
// public/images/sized/. Anything else, including a static file the script
// hasn't seen, is served as is. Firebase photos pass their own loader
// (lib/photoLoader.ts).
const sizes: Record<string, number[]> = staticImageSizes

export default function imageLoader({ src, width }: ImageLoaderProps): string {
  const fit = sizes[src]?.find(w => w >= width)
  if (fit === undefined) return src
  const name = src.slice('/images/'.length, src.lastIndexOf('.'))
  return `/images/sized/${name}-${fit}.webp`
}
