import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

const dry = parseArgs({ options: { 'dry-run': { type: 'boolean' } } }).values[
  'dry-run'
]
const registry = '--registry=https://registry.npmjs.org/'
const npm = (...args) => execFileSync('npm', args, { stdio: 'inherit' })
const manifest = readFileSync('package.json', 'utf8')
const { name, version } = JSON.parse(manifest)
const dir = mkdtempSync(join(tmpdir(), 'siebdruck-release-'))
let bumped = false
let published = false
try {
  if (!dry) npm('whoami', registry)
  npm('test')
  npm(
    'version',
    'patch',
    '--no-git-tag-version',
    '--ignore-scripts',
    '--package-lock=false',
  )
  bumped = true
  const next = JSON.parse(readFileSync('package.json', 'utf8')).version
  console.log(`${name} ${version} → ${next}`)
  npm('pack', '--ignore-scripts', '--pack-destination', dir)
  npm(
    'publish',
    join(dir, `${name}-${next}.tgz`),
    registry,
    '--access=public',
    ...(dry ? ['--dry-run'] : []),
  )
  published = !dry
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
} finally {
  if (bumped && !published) writeFileSync('package.json', manifest)
  rmSync(dir, { recursive: true, force: true })
}
