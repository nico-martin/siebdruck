import type { UserConfig } from 'vite'

type Size = readonly [number, number]
export interface SafeArea {
  name: string
  size: Size
  position?: 'center' | Size
}
export interface ExportPreset {
  name?: string
  format: 'png' | 'jpg' | 'webp'
  scale?: 1 | 2 | 3
  quality?: number
  transparent?: boolean
}
type Settings = {
  safeAreas?: readonly SafeArea[]
  exports?: readonly ExportPreset[]
}
export type Artboard<Props extends object = object> = {
  title: string
  size: Size
  props?: Props
  defaultVariant?: string
  variants?: Record<
    string,
    Settings & {
      title?: string
      size?: Size
      props?: Partial<Props>
    }
  >
} & Settings &
  ({ unit: 'px'; ppi?: never } | { unit: 'mm' | 'in'; ppi: number })

export interface Project {
  outDir?: string
  vite?: UserConfig
}

export function defineConfig(config: Project) {
  return config
}
export function defineArtboard<Props extends object = object>(
  config: Artboard<Props>,
) {
  if (
    !config.title ||
    config.size.length !== 2 ||
    !config.size.every((n) => Number.isFinite(n) && n > 0) ||
    !['px', 'mm', 'in'].includes(config.unit) ||
    (config.unit !== 'px' &&
      !(Number.isInteger(config.ppi) && config.ppi > 0 && config.ppi <= 65535))
  ) {
    throw new Error(
      'Expected a title, two positive dimensions, px/mm/in and an integer ppi for print.',
    )
  }
  if (
    config.defaultVariant !== undefined &&
    !Object.hasOwn(config.variants ?? {}, config.defaultVariant)
  )
    throw Error(`Unknown default variant: ${config.defaultVariant}`)
  for (const key of Object.keys(config.variants ?? {})) {
    if (!/^[a-zA-Z0-9_-]+$/.test(key)) throw Error(`Invalid variant ID: ${key}`)
  }
  for (const area of config.safeAreas ?? []) {
    const { x, y, w, h } = areaBounds(config, area)
    if (
      !area.name ||
      ![x, y, w, h].every(Number.isFinite) ||
      x < 0 ||
      y < 0 ||
      w <= 0 ||
      h <= 0 ||
      x + w > 1.000001 ||
      y + h > 1.000001
    )
      throw Error(`Safe area "${area.name}" must fit inside the artboard.`)
  }
  const names = new Set<string>()
  for (const p of config.exports ?? []) {
    const name = presetName(p)
    if (!name.trim() || names.has(name))
      throw Error('Export presets need distinct, non-empty names.')
    names.add(name)
    if (
      !['png', 'jpg', 'webp'].includes(p.format) ||
      ![1, 2, 3].includes(p.scale ?? 1) ||
      (config.unit !== 'px' && (p.scale ?? 1) !== 1) ||
      (p.transparent && p.format === 'jpg') ||
      (p.quality !== undefined &&
        (!Number.isInteger(p.quality) || p.quality < 1 || p.quality > 100))
    )
      throw Error(`Invalid export preset: ${p.name ?? p.format}`)
  }
  return config
}

export function areaBounds(board: Pick<Artboard, 'size'>, area: SafeArea) {
  const [width, height] = board.size
  const w = area.size[0] / width,
    h = area.size[1] / height
  const position = area.position
  if (!position || position === 'center')
    return { x: (1 - w) / 2, y: (1 - h) / 2, w, h }
  return { x: position[0] / width, y: position[1] / height, w, h }
}

export function presetName(p: ExportPreset) {
  return (
    p.name ??
    `${p.format.toUpperCase()} ${p.scale ?? 1}×${p.quality ? ` · ${p.quality}%` : ''}`
  )
}

export function expandArtboard(id: string, config: Artboard) {
  const { variants, defaultVariant, ...base } = defineArtboard(config)
  const entries = Object.entries(variants ?? {})
  if (defaultVariant)
    entries.sort(
      ([a], [b]) => Number(b === defaultVariant) - Number(a === defaultVariant),
    )
  return [
    ...(defaultVariant ? [] : [{ id, config: base }]),
    ...entries.map(([key, variant]) => ({
      id: `${id}@${key}`,
      config: defineArtboard({
        ...base,
        ...(variant.safeAreas && { safeAreas: variant.safeAreas }),
        ...(variant.exports && { exports: variant.exports }),
        title: variant.title ?? `${base.title} · ${key}`,
        size: variant.size ?? base.size,
        props: { ...base.props, ...variant.props },
      }),
    })),
  ]
}

export function dimensions(board: Artboard, scale = 1) {
  const factor = board.unit === 'mm' ? 1 / 25.4 : 1
  const layout = board.unit === 'px' ? 1 : factor * 96
  const output = board.unit === 'px' ? scale : factor * board.ppi
  const [w, h] = board.size
  return {
    width: w * layout,
    height: h * layout,
    pixels: [Math.round(w * output), Math.round(h * output)] as const,
  }
}
