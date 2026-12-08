'use client'

import React, { useState } from 'react'
import styles from '../page.module.scss'
import { reSerializePhotos } from '@/util/reSerializePhotos'
import { backfillBlurPlaceholders } from '@/util/backfillBlurPlaceholders'
import { backfillPhotoVariants } from '@/util/backfillPhotoVariants'
import AdminNav from '../AdminNav'
import AdminGate from '@/components/AdminGate'

const SettingsPage = () => {
  const [backfillStatus, setBackfillStatus] = useState<string>('')
  const [reSerializeStatus, setReSerializeStatus] = useState<string>('')
  const [backfillRunning, setBackfillRunning] = useState(false)
  const [reSerializeRunning, setReSerializeRunning] = useState(false)
  const [variantsStatus, setVariantsStatus] = useState<string>('')
  const [variantsRunning, setVariantsRunning] = useState(false)
  const anyRunning = backfillRunning || reSerializeRunning || variantsRunning

  const handleReSerializeClick = async () => {
    if (anyRunning) return
    setReSerializeRunning(true)
    setReSerializeStatus('Running…')
    try {
      const { count } = await reSerializePhotos()
      setReSerializeStatus(`Done. Renumbered ${count} photos.`)
    } catch (err) {
      console.error(err)
      setReSerializeStatus(`Error: ${(err as Error).message}`)
    } finally {
      setReSerializeRunning(false)
    }
  }

  const handleBackfillBlurs = async () => {
    if (anyRunning) return
    setBackfillRunning(true)
    setBackfillStatus('Running…')
    try {
      const { updated, skipped, failed } = await backfillBlurPlaceholders()
      setBackfillStatus(
        `Done. Updated ${updated}, skipped ${skipped}, failed ${failed}.`
      )
    } catch (err) {
      console.error(err)
      setBackfillStatus(`Error: ${(err as Error).message}`)
    } finally {
      setBackfillRunning(false)
    }
  }

  const handleBackfillVariants = async () => {
    if (anyRunning) return
    setVariantsRunning(true)
    setVariantsStatus('Loading photos…')
    try {
      const { updated, skipped, total, failed } = await backfillPhotoVariants(
        (done, count) => setVariantsStatus(`Working: ${done} of ${count}…`)
      )
      setVariantsStatus(
        failed
          ? `Stopped at photo ${failed.id}: ${failed.reason}. Updated ${updated}, skipped ${skipped} of ${total}. Fix the cause and run it again; it picks up where it stopped.`
          : `Done. Updated ${updated}, skipped ${skipped} of ${total}.`
      )
    } catch (err) {
      console.error(err)
      setVariantsStatus(`Error: ${(err as Error).message}`)
    } finally {
      setVariantsRunning(false)
    }
  }

  return (
    <AdminGate>
      <div className={styles.settingsPage}>
        <AdminNav />
        <div className={styles.buttons}>
          <button onClick={handleReSerializeClick} disabled={anyRunning}>
            Re-serialize Image Database
          </button>
          <button onClick={handleBackfillBlurs} disabled={anyRunning}>
            Backfill Blur Placeholders
          </button>
          <button onClick={handleBackfillVariants} disabled={anyRunning}>
            Generate Image Sizes
          </button>
          {reSerializeStatus && <p>{reSerializeStatus}</p>}
          {backfillStatus && <p>{backfillStatus}</p>}
          {variantsStatus && <p>{variantsStatus}</p>}
        </div>
      </div>
    </AdminGate>
  )
}

export default SettingsPage
