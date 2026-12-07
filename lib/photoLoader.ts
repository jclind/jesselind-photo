import type { ImageLoader } from 'next/image'
import { Photo } from '@/types/Photo'

// Requests up to this width get the 500px thumbnail. It covers every gallery
// grid cell (200px wide on desktop, about 195px at 3x on a phone), and
// matches the smallest deviceSizes entry in next.config.ts.
const THUMBNAIL_UP_TO = 640

// next/image loader for a Firebase photo. Each photo has two files in
// Storage, the original (already web sized, median about 420 KB) and the
// thumbnail, so the srcset chooses between those two instead of asking
// Vercel to resize the original.
export function photoLoader(
  photo: Pick<Photo, 'thumbnailUrl' | 'fullUrl'>
): ImageLoader {
  return ({ src, width }) => {
    if (width <= THUMBNAIL_UP_TO && photo.thumbnailUrl) return photo.thumbnailUrl
    return photo.fullUrl ?? src
  }
}
