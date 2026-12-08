import type { ImageLoader } from 'next/image'
import { Photo } from '@/types/Photo'

// Without variants, requests up to this width get the thumbnail (500px on the
// long edge, but barely compressed), and anything wider the original.
const THUMBNAIL_UP_TO = 640

// next/image loader for a Firebase photo. Nothing goes through Vercel's
// image optimizer: the srcset picks the smallest of the photo's compressed
// variants (util/photoVariants.ts) that is at least as wide as the request,
// and the original above the widest one. A photo not yet given variants
// falls back to its thumbnail and original.
export function photoLoader(
  photo: Pick<Photo, 'thumbnailUrl' | 'fullUrl' | 'variants'>
): ImageLoader {
  return ({ src, width }) => {
    const full = photo.fullUrl ?? src
    if (photo.variants) {
      return photo.variants.find(v => v.width >= width)?.url ?? full
    }
    if (width <= THUMBNAIL_UP_TO && photo.thumbnailUrl) return photo.thumbnailUrl
    return full
  }
}
