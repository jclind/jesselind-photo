import { Timestamp } from 'firebase/firestore/lite'

export interface Photo {
  id: string
  title: string
  category?: string
  projectID?: string
  description?: string
  thumbnailUrl?: string
  thumbnailPath?: string
  fullUrl?: string
  photoDate: Timestamp
  storagePath?: string
  location?: string
  height: number
  width: number
  sequenceNumber: number
  blurDataURL?: string
  // Compressed copies, narrowest first (util/photoVariants.ts). An empty
  // array means the original is narrower than every variant width; a missing
  // field means the photo hasn't been processed yet.
  variants?: PhotoVariant[]
}

export type PhotoVariant = {
  width: number
  url: string
}

export type PhotoRowsType = {
  rowPhotos: Photo[]
  height: number
  // False only for a last row whose photos stop short of the right edge.
  fillsWidth: boolean
}

export type PhotoViewerFilterType = {
  field: 'category' | 'projectID'
  value: string
}

export type PhotoLoadError = 'not-found' | 'fetch-failed' | 'image-failed'
