import React from 'react'
import Link from 'next/link'
import styles from './PhotoViewer.module.scss'
import { PhotoLoadError } from '@/types/Photo'

interface PhotoLoaderProps {
  showLoader: boolean
  error: PhotoLoadError | null
  // Gallery this viewer belongs to, for the way back out of an error.
  path: string
}

const ERROR_COPY: Record<PhotoLoadError, string> = {
  'not-found': 'Photo not found.',
  'fetch-failed': 'Error loading photo.',
  'image-failed': 'Error displaying photo.',
}

const PhotoLoader = ({ showLoader, error, path }: PhotoLoaderProps) => {
  if (!showLoader && !error) return null
  return (
    <>
      {showLoader && (
        <div role='status' aria-live='polite' className={styles.loadingMessage}>
          Loading...
        </div>
      )}
      {/* role='alert' carries an implicit assertive live region, so an error
          that lands after navigation is announced without waiting for a gap in
          screen reader output. The link sits outside it so the announcement
          stays one sentence. */}
      {error && (
        <div className={styles.errorState}>
          <div role='alert' className={styles.errorMessage}>
            {ERROR_COPY[error]}
          </div>
          <Link href={path} scroll={false}>
            Back to gallery
          </Link>
        </div>
      )}
    </>
  )
}

export default PhotoLoader
