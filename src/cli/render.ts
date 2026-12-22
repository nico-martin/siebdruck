import { parseArgs } from 'node:util'
import { connect } from 'node:net'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { realpathSync } from 'node:fs'

// Several projects can share a dependency directory via symlinks.
export function discovery(root: string) {
  const key = createHash('sha256').update(realpathSync(root)).digest('hex')
  return resolve(root, 'node_modules/.cache/siebdruck', key)
}

export function parseRender(args: string[]) {
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      format: { type: 'string', default: 'png' },
      scale: { type: 'string', default: '1' },
      quality: { type: 'string', default: '90' },
      transparent: { type: 'boolean', default: false },
      preset: { type: 'string' },
    },
  })
  const { format, transparent } = values
  const scale = Number(values.scale),
    quality = Number(values.quality)
  if (positionals.length !== 1 || !positionals[0])
    throw Error('Usage: siebdruck render <id>')
  if (
    values.preset !== undefined &&
    (!values.preset ||
      args.some((arg) =>
        /^--(format|quality|transparent|scale)(=|$)/.test(arg),
      ))
  )
    throw Error(
      'Use --preset by itself, without format, scale, quality or transparency flags.',
    )
  if (format !== 'png' && format !== 'jpg' && format !== 'webp')
    throw Error('Use png, jpg or webp. PDF requires the browser print dialog.')
  if (transparent && format === 'jpg') throw Error('JPG cannot be transparent.')
  if (
    ![1, 2, 3].includes(scale) ||
    !Number.isInteger(quality) ||
    quality < 1 ||
    quality > 100
  )
    throw Error(
      'Scale must be 1, 2 or 3. Quality must be an integer from 1 to 100.',
    )
  return {
    id: positionals[0],
    preset: values.preset,
    format: format as 'png' | 'jpg' | 'webp',
    scale,
    quality,
    transparent,
  }
}
export type RenderJob = ReturnType<typeof parseRender> & { request: string }

export async function render(args: string[]) {
  parseRender(args)
  const offline = Error(
    'Start siebdruck dev in this project and open the studio in a browser.',
  )
  const path = await readFile(discovery(process.cwd()), 'utf8').catch(() => {
    throw offline
  })
  const result = await new Promise<string>((resolve, reject) => {
    const socket = connect(path, () =>
      socket.write(JSON.stringify(args) + '\n'),
    )
    let reply = ''
    socket.setTimeout(65000, () => socket.destroy(Error('Render timed out')))
    socket.setEncoding('utf8').on('data', (chunk) => {
      reply += chunk
    })
    socket.on('error', () => reject(offline))
    socket.on('end', () => (reply ? resolve(reply) : reject(offline)))
  })
  const { file, error } = JSON.parse(result)
  if (error) throw Error(error)
  console.log(file)
}
