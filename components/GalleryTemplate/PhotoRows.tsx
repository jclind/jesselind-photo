'use client'

import React, { useMemo, useSyncExternalStore } from 'react'

import styles from './GalleryTemplate.module.scss'
import { Photo, PhotoRowsType } from '@/types/Photo'
import Link from 'next/link'
import Image from 'next/image'
import { getAspectRatioFromPhoto } from '@/util/photoDimentionFns'
import { getPhotoAlt } from '@/util/getPhotoAlt'
import { photoLoader } from '@/lib/photoLoader'

// Pack photos into rows, growing a row until it is short enough to keep.
const calculatePhotosRows = (
  originalPhotos: Photo[],
  pageW: number,
  pageH: number
) => {
  const MAX_ROW_HEIGHT = Math.min(700, pageH)
  const PREFERRED_ROW_HEIGHT = 600

  const photoRows: PhotoRowsType[] = []
  let currRowIndex = 0
  originalPhotos.forEach(photo => {
    const currR = getAspectRatioFromPhoto(photo)
    let rowHeight = 0

    if (currRowIndex >= photoRows.length) {
      rowHeight = pageW / currR
      photoRows.push({
        rowPhotos: [photo],
        height: rowHeight > MAX_ROW_HEIGHT ? PREFERRED_ROW_HEIGHT : rowHeight,
        fillsWidth: rowHeight <= MAX_ROW_HEIGHT,
      })
    } else {
      const newRowPhotos = [...photoRows[currRowIndex].rowPhotos, photo]
      const currRowRatioSum = newRowPhotos.reduce(
        (sum, rowPhoto) => sum + getAspectRatioFromPhoto(rowPhoto),
        0
      )
      rowHeight = pageW / currRowRatioSum

      photoRows[currRowIndex] = {
        rowPhotos: newRowPhotos,
        height: rowHeight,
        fillsWidth: true,
      }
    }

    if (rowHeight <= MAX_ROW_HEIGHT) {
      currRowIndex++
    }
  })

  return photoRows
}

// Row heights depend on the viewport, which React can only read on the client.
// The snapshot is a string so repeat reads of an unchanged size compare equal.
//
// Resize can fire many times per frame, and each notification repacks every row
// and re-renders the whole gallery. Coalescing to one rAF caps that at once per
// frame while still tracking the window as it is dragged.
const subscribeToViewport = (onChange: () => void) => {
  let frame = 0
  const onResize = () => {
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      onChange()
    })
  }
  window.addEventListener('resize', onResize)
  return () => {
    if (frame) cancelAnimationFrame(frame)
    window.removeEventListener('resize', onResize)
  }
}
// clientWidth leaves out a classic scrollbar, which innerWidth counts.
const getViewportSnapshot = () =>
  `${document.documentElement.clientWidth}x${window.innerHeight}`
const getServerViewportSnapshot = () => null

const PhotoRows = ({
  photos,
  createFullImagePath,
}: {
  photos: Photo[]
  createFullImagePath: (photo: Photo) => string
}) => {
  const viewport = useSyncExternalStore(
    subscribeToViewport,
    getViewportSnapshot,
    getServerViewportSnapshot
  )

  const formattedPhotos = useMemo(() => {
    if (!viewport || photos.length === 0) return []
    const [pageW, pageH] = viewport.split('x').map(Number)
    return calculatePhotosRows(photos, pageW, pageH)
  }, [photos, viewport])

  if (formattedPhotos.length <= 0) return null

  return (
    <div className={styles.photos_row}>
      {formattedPhotos.map((row, index) => {
        // Whole-pixel rows, so each row starts where the last one ended. A
        // fractional row taller than its rounded images let the white page
        // show through as a hairline between rows.
        const h = Math.round(row.height)
        return (
          <div className={styles.row} style={{ height: h }} key={index}>
            {row.rowPhotos.map(photo => {
              const r = getAspectRatioFromPhoto(photo)
              const w = h * r

              return (
                <Link
                  href={createFullImagePath(photo)}
                  key={photo.id}
                  className={styles.cell}
                  // In a full row, flexbox splits the exact row width in
                  // proportion to each photo's width. Summing rounded widths
                  // left a 1px gap at the right edge on some rows. The grow
                  // factor is w, not r: grow factors summing under 1 (one
                  // portrait photo on a phone) fill only part of the row.
                  style={
                    row.fillsWidth ? { flex: `${w} 1 0` } : { width: w }
                  }
                  onMouseEnter={() => {
                    if (photo.fullUrl) {
                      const img = new window.Image()
                      img.src = photo.fullUrl
                    }
                  }}
                >
                  {photo.fullUrl && (
                    <Image
                      src={photo.fullUrl}
                      loader={photoLoader(photo)}
                      alt={getPhotoAlt(photo)}
                      width={Math.round(w)}
                      height={h}
                      // The row packing already knows the rendered width.
                      sizes={`${Math.ceil(w)}px`}
                    />
                  )}
                </Link>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

export default PhotoRows
