import { existsSync } from 'node:fs'
import {
  mkdir,
  readFile,
  writeFile,
  appendFile,
  readdir,
} from 'node:fs/promises'
import { basename, resolve, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { execFileSync } from 'node:child_process'

const core = fileURLToPath(new URL('../../', import.meta.url))
const starter = `import { defineArtboard } from 'siebdruck'

type Props = { headline: string }
export const config = defineArtboard<Props>({
  title: 'Poster',
  size: [1080, 1350],
  unit: 'px',
  props: { headline: 'Hello.' },
  variants: {
    square: { size: [1080, 1080], props: { headline: 'Hi.' } },
  },
})

export default function Poster({ headline }: Props) {
  return <div style={{
    display: 'grid', placeItems: 'center', background: '#f5eecf',
    color: '#2436bd', font: 'bold 32cqw system-ui', letterSpacing: '-.07em',
  }}>{headline}</div>
}
`

async function ensureLines(path: string, lines: string[]) {
  const text = existsSync(path) ? await readFile(path, 'utf8') : ''
  const missing = lines.filter((line) => !text.split(/\r?\n/).includes(line))
  if (missing.length)
    await appendFile(
      path,
      (text && !text.endsWith('\n') ? '\n' : '') + missing.join('\n') + '\n',
    )
}

export async function init(args: string[]) {
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    options: { 'no-install': { type: 'boolean' } },
  })
  if (positionals.length > 1)
    throw Error('Usage: siebdruck init [directory] [--no-install]')
  const root = resolve(positionals[0] ?? '.')
  const at = (file: string) => resolve(root, file)
  const pkg = at('package.json')
  const data = existsSync(pkg)
    ? JSON.parse(await readFile(pkg, 'utf8'))
    : {
        name: basename(root)
          .toLowerCase()
          .replace(/[^a-z0-9_-]+/g, '-'),
        private: true,
        type: 'module',
      }
  if (root === resolve(core) || data.name === 'siebdruck')
    throw Error('Choose a project directory outside the core package.')
  const before = JSON.stringify(data)
  const pm = existsSync(at('pnpm-lock.yaml'))
    ? 'pnpm'
    : existsSync(at('package-lock.json'))
      ? 'npm'
      : existsSync(at('yarn.lock'))
        ? 'yarn'
        : process.env.npm_config_user_agent?.startsWith('pnpm/')
          ? 'pnpm'
          : 'npm'
  const version = JSON.parse(
    await readFile(resolve(core, 'package.json'), 'utf8'),
  ).version
  const local = existsSync(resolve(core, 'src/cli/init.ts'))
  const spec = local
    ? `${pm === 'pnpm' ? 'link' : 'file'}:${relative(root, core)}`
    : `^${version}`
  data.scripts ??= {}
  const script =
    data.scripts.dev && data.scripts.dev !== 'siebdruck dev'
      ? 'siebdruck'
      : 'dev'
  if (data.scripts[script] && data.scripts[script] !== 'siebdruck dev')
    throw Error('Existing dev and siebdruck scripts are occupied.')
  data.scripts[script] = 'siebdruck dev'
  for (const [dep, range] of Object.entries({
    react: '^19',
    'react-dom': '^19',
    siebdruck: spec,
    '@types/react': '^19',
  })) {
    if (data.dependencies?.[dep] || data.devDependencies?.[dep]) continue
    const group = dep.startsWith('@types/') ? 'devDependencies' : 'dependencies'
    data[group] ??= {}
    data[group][dep] = range
  }
  for (const dir of ['assets', 'artboards', 'shared', 'out'])
    await mkdir(at(dir), { recursive: true })
  if (before !== JSON.stringify(data))
    await writeFile(pkg, JSON.stringify(data, null, 2) + '\n')
  if (!(await readdir(at('artboards'))).some((f) => f.endsWith('.tsx')))
    await writeFile(at('artboards/poster.tsx'), starter, { flag: 'wx' })
  await ensureLines(at('.gitignore'), ['node_modules/', 'out/'])
  const docs = 'node_modules/siebdruck/docs/index.md'
  const agents = at('AGENTS.md')
  const instructions = existsSync(agents) ? await readFile(agents, 'utf8') : ''
  const brand =
    ['BRAND.md', 'BRANDING.md'].find((file) => existsSync(at(file))) ??
    'BRAND.md'
  if (!existsSync(at(brand)))
    await writeFile(
      at(brand),
      `# Brand guide

## Audience and voice

Who are the graphics for? Record the preferred spelling, tone and example copy.

## Identity

Link to approved logos, fonts and artwork. Describe clear space, minimum sizes,
color roles, typography and light or dark backgrounds. Link to shared styles
for exact values so changes only need to be made once.

## Layout and formats

List recurring formats, crops, accessibility requirements and reference artboards.
`,
      { flag: 'wx' },
    )
  const additions = []
  if (!instructions.includes(docs))
    additions.push(`Before creating or changing an artboard, read \`${docs}\`.`)
  if (!instructions.includes(brand))
    additions.push(
      `Follow [${brand}](${brand}) for branding and design decisions.`,
    )
  if (!instructions)
    additions.push(
      `Describe the project's purpose and delivery requirements here. Keep editable graphics in \`artboards/\`, reusable code in \`shared/\` and source assets in \`assets/\`. Preview changes and check the rendered output. Regenerate files in \`out/\` from source.`,
    )
  if (additions.length)
    await appendFile(
      agents,
      `${instructions ? '\n\n' : ''}${instructions.includes(docs) ? '' : '## Siebdruck\n\n'}${additions.join('\n\n')}\n`,
    )
  if (!values['no-install'])
    execFileSync(pm, ['install'], { cwd: root, stdio: 'inherit' })
  console.log(
    `Project: ${root}\n${values['no-install'] ? pm + ' install\n' : ''}${pm} run ${script}`,
  )
}
