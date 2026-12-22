import { dimensions, type Artboard } from '../index.js'
import { ready } from './index.js'

export function pageSize(config: Artboard, bleed: number) {
  if (!Number.isFinite(bleed) || bleed < 0 || bleed > 50)
    throw Error('Bleed must be 0–50 mm.')
  const { width, height } = dimensions(config)
  return [width, height].map((n) =>
    Number(((n * 25.4) / 96 + 2 * bleed).toFixed(6)),
  )
}

export async function printBoard(
  node: HTMLElement,
  config: Artboard,
  bleed: number,
) {
  const [w, h] = pageSize(config, bleed)
  document.title = config.title
  const css = document.createElement('style')
  css.textContent = `@page {size:${w}mm ${h}mm; margin:0}
    html,body {margin:0!important;padding:0!important;overflow:hidden!important}
    body {position:relative;width:${w}mm;height:${h}mm;print-color-adjust:exact;-webkit-print-color-adjust:exact}
    @media print {html,body {width:100%;height:100%}}`
  document.head.append(css)
  node.style.setProperty('--siebdruck-bleed', bleed + 'mm')
  Object.assign(node.style, {
    position: 'absolute',
    left: bleed + 'mm',
    top: bleed + 'mm',
    overflow: 'visible',
  })
  await ready(node)
  window.print()
}
