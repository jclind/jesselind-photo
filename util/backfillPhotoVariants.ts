import { collection, getDocs, updateDoc } from 'firebase/firestore/lite'
import { db } from '@/lib/firebase'
import { Photo } from '@/types/Photo'
import { uploadVariants } from './photoVariants'

export type VariantBackfillResult = {
  updated: number
  skipped: number
  total: number
  // The photo it stopped on, if any. Nothing after it was touched.
  failed?: { id: string; reason: string }
}

// Gives every photo without a `variants` field its compressed copies: fetches
// the original, resizes it in this browser, uploads the copies, then writes
// the field. Safe to run again: photos that have the field are skipped, and a
// photo that failed halfway uploads the same names over its earlier objects.
//
// It stops at the first failure, so a rules or CORS problem costs one photo's
// objects, not hundreds. The browser reads each original's pixels, which
// needs this site's origin in the Storage bucket's CORS config.
export async function backfillPhotoVariants(
  onProgress?: (done: number, total: number) => void
): Promise<VariantBackfillResult> {
  const snap = await getDocs(collection(db, 'photos'))
  const total = snap.docs.length
  let updated = 0
  let skipped = 0

  for (const [index, docSnap] of snap.docs.entries()) {
    onProgress?.(index, total)
    const photo = docSnap.data() as Photo
    if (Array.isArray(photo.variants)) {
      skipped++
      continue
    }
    const id = photo.id ?? docSnap.id
    try {
      // Only ever fetch from Firebase Storage, like the blur backfill: a
      // forged fullUrl would otherwise make this a GET to any host.
      if (!photo.fullUrl) throw new Error('no fullUrl')
      const host = new URL(photo.fullUrl).hostname
      if (host !== 'firebasestorage.googleapis.com') {
        throw new Error(`untrusted host ${host}`)
      }
      const res = await fetch(photo.fullUrl, { mode: 'cors' })
      if (!res.ok) throw new Error(`HTTP ${res.status} fetching the original`)
      const variants = await uploadVariants(docSnap.id, await res.blob())
      await updateDoc(docSnap.ref, { variants })
      updated++
    } catch (err) {
      console.error(`Variant backfill stopped at ${id}:`, err)
      const reason =
        err instanceof TypeError && err.message.includes('fetch')
          ? `${err.message} (likely CORS: is this origin in the bucket's CORS config?)`
          : (err as Error).message
      return { updated, skipped, total, failed: { id, reason } }
    }
  }
  onProgress?.(total, total)
  return { updated, skipped, total }
}
