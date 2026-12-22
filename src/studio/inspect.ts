import { areaBounds, dimensions, type Artboard } from '../index.js'

export type Issue = { level: 'error' | 'warning'; message: string }
export type Report = {
  group?: string
  defaultVariant?: string
  id: string
  title?: string
  size?: readonly number[]
  unit?: string
  ppi?: number
  safeAreas?: Artboard['safeAreas']
  exports?: Artboard['exports']
  elements?: ReturnType<typeof describe>[]
  file?: string
  issues?: Issue[]
  error?: string
}

const round = (n: number) => Math.round(n * 100) / 100
export function describe(node: Element, root: HTMLElement, config: Artboard) {
  const base = root.getBoundingClientRect()
  const box = node.getBoundingClientRect()
  const style = getComputedStyle(node)
  const [w, h] = config.size
  return {
    element:
      node.localName +
      (node.id ? '#' + node.id : '') +
      Array.from(node.classList)
        .map((c) => '.' + c)
        .join(''),
    text: (node.getAttribute('alt') ?? node.textContent ?? '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 100),
    x: round(((box.x - base.x) * w) / base.width),
    y: round(((box.y - base.y) * h) / base.height),
    width: round((box.width * w) / base.width),
    height: round((box.height * h) / base.height),
    unit: config.unit,
    font: style.fontFamily,
    fontSize: style.fontSize,
    weight: style.fontWeight,
    color: node instanceof SVGElement ? style.fill : style.color,
    padding: style.padding,
    margin: style.margin,
    gap: style.gap,
  }
}

const generic =
  /^(system-ui|ui-.+|sans-serif|serif|monospace|cursive|fantasy|emoji|math|[a-z]+-body)$/i
function hasFont(family: string) {
  if (generic.test(family)) return true
  const canvas = document.createElement('canvas').getContext('2d')!
  const sample = 'QqWimå@0123456789'
  return ['serif', 'monospace', 'sans-serif'].some((fallback) => {
    canvas.font = `38px ${fallback}`
    const before = canvas.measureText(sample).width
    canvas.font = `38px "${family}",${fallback}`
    return canvas.measureText(sample).width !== before
  })
}

export async function inspectBoard(
  root: HTMLElement,
  config: Artboard,
  details: boolean,
) {
  const issues: Issue[] = []
  const elements: ReturnType<typeof describe>[] = []
  const images = Array.from(root.querySelectorAll('img'))
  await Promise.all(
    images.map(async (img) => {
      img.loading = 'eager'
      try {
        await img.decode()
      } catch {
        issues.push({
          level: 'error',
          message: `Broken image: ${img.getAttribute('src')}`,
        })
      }
    }),
  )
  root.getBoundingClientRect()
  await document.fonts.ready
  const [w, h] = config.size
  const [pw, ph] = dimensions(config).pixels
  const fonts = new Set<string>()
  const warn = (message: string) => issues.push({ level: 'warning', message })
  for (const node of root.querySelectorAll('*')) {
    if (
      node.closest(
        'defs,style,script,clipPath,mask,pattern,filter,symbol,[data-siebdruck-ignore]',
      )
    )
      continue
    const style = getComputedStyle(node)
    if (style.display === 'none' || style.visibility === 'hidden') continue
    const el = describe(node, root, config)
    if (!el.width && !el.height) continue
    if (details) elements.push(el)
    const label = el.element + (el.text ? ` "${el.text.slice(0, 40)}"` : '')
    const text = Array.from(node.childNodes).some(
      (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim(),
    )
    if (text) fonts.add(el.font.split(',')[0].replace(/["']/g, '').trim())
    if (
      node instanceof HTMLImageElement &&
      node.naturalWidth &&
      !/\.svg(?:$|[?#])|^data:image\/svg/i.test(node.src)
    ) {
      if (
        node.naturalWidth + 1 < (el.width * pw) / w ||
        node.naturalHeight + 1 < (el.height * ph) / h
      )
        warn(
          `Low resolution: ${label} is ${node.naturalWidth} × ${node.naturalHeight} for ${Math.round((el.width * pw) / w)} × ${Math.round((el.height * ph) / h)} output pixels.`,
        )
    }
    if (node instanceof HTMLElement) {
      if (
        (node.scrollWidth > node.clientWidth + 1 &&
          /auto|scroll/.test(style.overflowX)) ||
        (node.scrollHeight > node.clientHeight + 1 &&
          /auto|scroll/.test(style.overflowY))
      )
        warn(`Scrollable content: ${label}`)
      if (
        text &&
        style.display !== 'inline' &&
        ((node.scrollWidth > node.clientWidth + 1 &&
          /hidden|clip/.test(style.overflowX)) ||
          (node.scrollHeight > node.clientHeight + 1 &&
            /hidden|clip/.test(style.overflowY)))
      )
        warn(`Clipped text: ${label}`)
    }
    if (node.closest('[data-bleed]')) continue
    if (
      el.x < -0.05 ||
      el.y < -0.05 ||
      el.x + el.width > w + 0.05 ||
      el.y + el.height > h + 0.05
    )
      warn(`Extends outside artboard: ${label}`)
    if (text || node.matches('img,image,[data-safe]')) {
      for (const area of config.safeAreas ?? []) {
        const b = areaBounds(config, area)
        if (
          el.x < b.x * w - 0.05 ||
          el.y < b.y * h - 0.05 ||
          el.x + el.width > (b.x + b.w) * w + 0.05 ||
          el.y + el.height > (b.y + b.h) * h + 0.05
        )
          warn(`Outside ${area.name}: ${label}`)
      }
    }
  }
  for (const font of fonts)
    if (!hasFont(font))
      issues.push({ level: 'error', message: `Missing font: ${font}` })
  return { issues, elements: details ? elements : undefined }
}
