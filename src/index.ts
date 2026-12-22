import type { UserConfig } from 'vite'

type Size = readonly [number, number]
export type Artboard<Props extends object = object> = {
  title: string
  size: Size
  props?: Props
  variants?: Record<
    string,
    {
      title?: string
      size?: Size
      props?: Partial<Props>
    }
  >
} & ({ unit: 'px'; ppi?: never } | { unit: 'mm' | 'in'; ppi: number })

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
  for (const key of Object.keys(config.variants ?? {})) {
    if (!/^[a-zA-Z0-9_-]+$/.test(key)) throw Error(`Invalid variant ID: ${key}`)
  }
  return config
}

export function expandArtboard(id: string, config: Artboard) {
  const { variants, ...base } = defineArtboard(config)
  return [
    { id, config: base },
    ...Object.entries(variants ?? {}).map(([key, variant]) => ({
      id: `${id}@${key}`,
      config: defineArtboard({
        ...base,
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
