import { ref, uploadBytes, getDownloadURL, StorageReference } from 'firebase/storage'
import { storage } from '@/lib/firebase'
import { PhotoVariant } from '@/types/Photo'

// Widths of the compressed copies each photo gets, next to its original and
// thumbnail. 400 fits a desktop grid cell at 2x, 640 a phone grid cell at 3x,
// 1280 the rows view and smaller screens. lib/photoLoader.ts picks the
// smallest one at least as wide as the browser asks for, and the original
// above that. Each width here needs an entry in imageSizes or deviceSizes
// in next.config.ts, or the srcset never offers it.
export const VARIANT_WIDTHS = [400, 640, 1280]

// Vercel's optimizer used 75. A little higher, because the posters showed
// that 75 smears film grain.
const WEBP_QUALITY = 0.8

// Variant objects are written once per name, so browsers may keep them a year.
export const IMMUTABLE_METADATA = {
  cacheControl: 'public, max-age=31536000, immutable',
}

// `thumbnails/<docKey>-w<width>.webp`. The doc key prefix is what the Storage
// rules' orphan check reads, so a failed new upload can still clean these up,
// and nothing can delete them while the photo doc exists.
export function variantPath(docKey: string, width: number): string {
  return `thumbnails/${docKey}-w${width}.webp`
}

// Resizes the image once per width narrower than the source. Chrome and
// Firefox encode WebP from a canvas; Safari silently returns PNG instead, and
// that is refused here rather than stored under a .webp name.
export async function makeVariantBlobs(
  source: Blob
): Promise<{ width: number; blob: Blob }[]> {
  const bitmap = await createImageBitmap(source)
  try {
    const out: { width: number; blob: Blob }[] = []
    for (const width of VARIANT_WIDTHS) {
      if (width >= bitmap.width) break
      const height = Math.max(1, Math.round((bitmap.height * width) / bitmap.width))
      const resized = await createImageBitmap(bitmap, {
        resizeWidth: width,
        resizeHeight: height,
        resizeQuality: 'high',
      })
      const canvas = new OffscreenCanvas(width, height)
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas 2D context unavailable')
      ctx.drawImage(resized, 0, 0)
      resized.close()
      const blob = await canvas.convertToBlob({
        type: 'image/webp',
        quality: WEBP_QUALITY,
      })
      if (blob.type !== 'image/webp') {
        throw new Error('This browser cannot encode WebP. Use Chrome or Firefox.')
      }
      out.push({ width, blob })
    }
    return out
  } finally {
    bitmap.close()
  }
}

// Makes and uploads every variant for one photo. `onUploaded` hears about each
// object as soon as it exists, so a caller can clean up after a later failure.
export async function uploadVariants(
  docKey: string,
  source: Blob,
  onUploaded?: (objectRef: StorageReference) => void
): Promise<PhotoVariant[]> {
  const variants: PhotoVariant[] = []
  for (const { width, blob } of await makeVariantBlobs(source)) {
    const objectRef = ref(storage, variantPath(docKey, width))
    await uploadBytes(objectRef, blob, IMMUTABLE_METADATA)
    onUploaded?.(objectRef)
    variants.push({ width, url: await getDownloadURL(objectRef) })
  }
  return variants
}
