// Pre-builds smaller copies of the static photos in public/images/home and
// public/images/collections, so next/image can offer a srcset without Vercel's
// image optimizer (lib/imageLoader.ts picks from them). Run it after adding or
// replacing one of those files, then commit public/images/sized/ and
// lib/staticImageSizes.json:
//
//   node scripts/resize-static-images.mjs
//
// public/ serves /images/* with a one-year immutable cache, and these copies
// keep their names when a source changes, so replacing a live photo needs a
// new filename, the same as the project posters.
//
// These are the deviceSizes in next.config.ts, less 1280, which only the
// Firebase photo copies need; the loader serves 1600 for it. A width at or above the
// source's own width is skipped: the loader serves the original for those.
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const WIDTHS = [640, 1080, 1600, 2400]
const DIRS = ['home', 'collections']
// Higher than the optimizer's default 75, which visibly smeared film grain on
// the project posters.
const QUALITY = 82

const root = path.resolve(import.meta.dirname, '..')
const publicDir = path.join(root, 'public')
const outRoot = path.join(publicDir, 'images', 'sized')
const manifest = {}

fs.rmSync(outRoot, { recursive: true, force: true })

for (const dir of DIRS) {
  const srcDir = path.join(publicDir, 'images', dir)
  fs.mkdirSync(path.join(outRoot, dir), { recursive: true })
  for (const file of fs.readdirSync(srcDir).sort()) {
    if (!/\.(webp|jpe?g|png)$/i.test(file)) continue
    const srcPath = path.join(srcDir, file)
    const { width } = await sharp(srcPath).metadata()
    const base = file.replace(/\.[^.]+$/, '')
    const widths = []
    for (const w of WIDTHS) {
      if (w >= width) break
      await sharp(srcPath)
        .resize({ width: w })
        .webp({ quality: QUALITY, effort: 6 })
        .toFile(path.join(outRoot, dir, `${base}-${w}.webp`))
      widths.push(w)
    }
    manifest[`/images/${dir}/${file}`] = widths
    console.log(`${dir}/${file} (${width}px): ${widths.join(', ') || 'original only'}`)
  }
}

fs.writeFileSync(
  path.join(root, 'lib', 'staticImageSizes.json'),
  JSON.stringify(manifest, null, 2) + '\n'
)
