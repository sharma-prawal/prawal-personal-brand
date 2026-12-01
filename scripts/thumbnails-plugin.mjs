// Small WebP thumbnails for images shown as thumbnails (event strips, ledger
// rows, course lists). Without them a 90px frame downloads a 400–600 KB
// original and sits empty until it arrives.
//
// A thumbnail for /media/a/b.jpg is served at /thumbs/media/a/b.jpg.webp
// (see thumbSrc in src/data/imageMetadata.js). The build writes every one to
// dist/thumbs; the dev server makes them on request. Originals are untouched
// and still open in the lightbox.
//
// Each image also gets 800px and 1200px "display" copies (/thumbs/media/a/b.jpg.800.webp,
// .1200.webp; see responsiveSrcSet) for photos shown large, and a 240px copy
// (.240.webp; see thumbSrcSet) for the smallest thumbnail frames.
import { mkdir, readdir, readFile } from 'node:fs/promises'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'
import sharp from 'sharp'
import { mobilePortraitSuffix, mobilePortraitWidths, profilePortrait } from '../src/data/mediaAssets.js'

// Published suffix → output width. Longest suffix first, so matching a request
// path picks ".1200.webp" before ".webp".
const SIZES = [
  { suffix: '.1200.webp', width: 1200, quality: 76 }, // ~600px frames on 2x screens
  { suffix: '.800.webp', width: 800, quality: 76 }, // ~400px frames on 2x screens
  { suffix: '.240.webp', width: 240, quality: 72 }, // ~120px thumbnail frames on 2x screens
  { suffix: '.webp', width: 480, quality: 72 } // covers 240px frames on 2x screens
]
const RASTER = new Set(['.jpg', '.jpeg', '.png', '.webp'])
const portraitSizes = mobilePortraitWidths.map((width) => ({
  suffix: mobilePortraitSuffix(width), width, quality: width === 480 ? 72 : 76, square: true
}))

function makeThumb(input, { width, quality, square }) {
  return sharp(input)
    .rotate() // respect EXIF orientation from phone photos
    .resize({ width, height: square ? width : undefined, position: 'north', withoutEnlargement: true })
    .webp({ quality })
}

async function listImages(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const nested = await Promise.all(entries.map((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return listImages(path)
    return RASTER.has(extname(entry.name).toLowerCase()) ? [path] : []
  }))
  return nested.flat()
}

export default function thumbnails({ publicDir = 'public', outDir = 'dist' } = {}) {
  const mediaDir = resolve(publicDir, 'media')
  const portrait = resolve(publicDir, '.' + profilePortrait.src)
  const cache = new Map()

  return {
    name: 'thumbnails',

    configureServer(server) {
      server.middlewares.use('/thumbs/', async (req, res, next) => {
        const path = decodeURIComponent(req.url.split('?')[0])
        const size = [...portraitSizes, ...SIZES].find(({ suffix }) => path.endsWith(suffix))
        if (!path.startsWith('/media/') || !size) return next()
        const source = resolve(publicDir, '.' + path.slice(0, -size.suffix.length))
        if (!source.startsWith(mediaDir + sep) || (size.square && source !== portrait)) return next()
        try {
          if (!cache.has(path)) cache.set(path, await makeThumb(await readFile(source), size).toBuffer())
          res.setHeader('Content-Type', 'image/webp')
          res.end(cache.get(path))
        } catch {
          next()
        }
      })
    },

    apply: (_config, { command, isSsrBuild }) => command === 'serve' || !isSsrBuild,

    async closeBundle() {
      if (this.meta?.watchMode) return
      const images = await listImages(mediaDir)
      const queue = images.flatMap((source) =>
        (source === portrait ? [...SIZES, ...portraitSizes] : SIZES).map((size) => ({ source, size }))
      )
      const total = queue.length
      const worker = async () => {
        for (let job = queue.shift(); job; job = queue.shift()) {
          const target = join(outDir, 'thumbs', 'media', relative(mediaDir, job.source) + job.size.suffix)
          await mkdir(dirname(target), { recursive: true })
          await makeThumb(job.source, job.size).toFile(target)
        }
      }
      await Promise.all(Array.from({ length: 8 }, worker))
      console.log(`thumbnails: wrote ${total} resized copies of ${images.length} images`)
    }
  }
}
