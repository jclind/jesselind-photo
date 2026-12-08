import Image from 'next/image'
import styles from './page.module.scss'
import HomeImages from './HomeImages'
import JsonLd from '@/components/JsonLd'
import { buildSiteAndPersonLd } from '@/lib/jsonLd'

export const metadata = {
  title: 'Home | Jesse Lind Photography',
}
export default function Home() {
  return (
    <div className={styles.hero}>
      <h1 className='visually-hidden'>Jesse Lind Photography</h1>
      <JsonLd data={buildSiteAndPersonLd()} />
      <div className={styles.content}>
        <Image
          src='/images/logo.webp'
          unoptimized
          alt='Jesse Lind Photography Logo'
          className={styles.logo}
          width={608}
          height={314}
          priority
          fetchPriority='high'
          sizes='100px'
        />
        <HomeImages />
      </div>
    </div>
  )
}
