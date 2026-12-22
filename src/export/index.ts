import { snapdom } from '@zumer/snapdom'
import { dimensions, type Artboard } from '../index.js'
import { density } from './density.js'

export type Format = 'png' | 'jpg' | 'webp'
export async function ready(node: HTMLElement) {
  node.getBoundingClientRect()
  await Promise.all(
    Array.from(node.querySelectorAll('img'), (img) => img.decode()),
  )
  await document.fonts.ready
}

export async function snapshot(id: string, config: Artboard) {
  const node = document.getElementById('siebdruck-' + id)
  if (!node) throw Error('Artboard is not mounted')
  await ready(node)
  const { width, height } = dimensions(config)
  const canvas = await snapdom.toCanvas(node, {
    width: Math.round(width),
    height: Math.round(height),
    dpr: 1,
    embedFonts: true,
    backgroundColor: '#fff',
  })
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(Error('Could not capture snapshot.')),
      'image/png',
    ),
  )
}
export async function saveExport(file: string, blob: Blob) {
  const response = await fetch('/__export/' + encodeURIComponent(file), {
    method: 'POST',
    body: blob,
    headers: { 'X-Siebdruck': 'save' },
  })
  if (!response.ok) throw Error('Could not save to the project')
}
interface Options {
  config: Artboard
  format: Format
  quality: number
  scale: number
  transparent: boolean
}
export async function renderCanvas(
  id: string,
  { config, format, scale, transparent }: Omit<Options, 'quality'>,
) {
  const node = document.getElementById('siebdruck-' + id)
  if (!node) throw Error('Artboard is not mounted')
  await ready(node)
  const [width, height] = dimensions(config, scale).pixels
  const canvas = await snapdom.toCanvas(node, {
    width,
    height,
    dpr: 1,
    embedFonts: true,
    backgroundColor:
      transparent && format !== 'jpg' ? 'transparent' : '#ffffff',
  })
  if (canvas.width !== width || canvas.height !== height)
    throw Error('Output exceeds browser canvas limits')
  return canvas
}
export async function renderArtboard(
  id: string,
  options: Options,
): Promise<Blob> {
  const { config, format, quality, scale } = options
  const canvas = await renderCanvas(id, options)
  const type = format === 'jpg' ? 'image/jpeg' : 'image/' + format
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => {
        if (b?.type === type) resolve(b)
        else reject(Error(`Browser could not encode ${format}`))
      },
      type,
      quality / 100,
    ),
  )
  return format === 'webp' ? blob : density(blob, config.ppi ?? 96 * scale)
}
