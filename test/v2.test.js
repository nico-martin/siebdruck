import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { expandArtboard } from '../dist/index.js'
import { parseRender } from '../dist/cli/render.js'
import { init } from '../dist/cli/init.js'
import { pageSize } from '../dist/export/print.js'

test('init preserves existing instructions, scripts and designs across reruns', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'sd-init-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const file = (name) => join(root, name)
  await writeFile(
    file('package.json'),
    JSON.stringify({ name: 'existing', scripts: { dev: 'vite' } }),
  )
  await writeFile(file('AGENTS.md'), 'Existing instructions')
  await init([root, '--no-install'])
  assert.match(await readFile(file('BRAND.md'), 'utf8'), /# Brand guide/)
  await writeFile(file('BRAND.md'), 'Custom palette')
  await writeFile(file('artboards/poster.tsx'), 'my board')
  await init([root, '--no-install'])
  const pkg = JSON.parse(await readFile(file('package.json'), 'utf8'))
  assert.deepEqual(pkg.scripts, { dev: 'vite', siebdruck: 'siebdruck dev' })
  const instructions = await readFile(file('AGENTS.md'), 'utf8')
  assert.match(instructions, /^Existing instructions/)
  assert.equal(instructions.split('[BRAND.md](BRAND.md)').length, 2)
  assert.equal(await readFile(file('BRAND.md'), 'utf8'), 'Custom palette')
  assert.equal(
    instructions.split('node_modules/siebdruck/docs/index.md').length,
    2,
  )
  assert.equal(await readFile(file('artboards/poster.tsx'), 'utf8'), 'my board')
})
test('init links an existing BRANDING.md without creating a second guide', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'sd-brand-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  await writeFile(join(root, 'BRANDING.md'), 'Our typography')
  await init([root, '--no-install'])
  const instructions = await readFile(join(root, 'AGENTS.md'), 'utf8')
  assert.match(instructions, /\[BRANDING\.md\]\(BRANDING\.md\)/)
  assert.equal(
    await readFile(join(root, 'BRANDING.md'), 'utf8'),
    'Our typography',
  )
  await assert.rejects(readFile(join(root, 'BRAND.md')), { code: 'ENOENT' })
})
test('variant overrides selected props and size without changing the base', () => {
  const base = {
    title: 'Test',
    size: [10, 20],
    unit: 'px',
    props: { x: 1, y: 2 },
  }
  const [original, variant] = expandArtboard('test', {
    ...base,
    variants: { wide: { size: [30, 20], props: { x: 3 } } },
  })
  assert.deepEqual(original.config, base)
  assert.equal(variant.id, 'test@wide')
  assert.deepEqual(variant.config.props, { x: 3, y: 2 })
  assert.deepEqual(variant.config.size, [30, 20])
  assert.throws(() =>
    expandArtboard('test', { ...base, variants: { '../bad': {} } }),
  )
})
test('render validates raster options', () => {
  assert.equal(parseRender(['post@story']).format, 'png')
  assert.throws(() => parseRender(['post', '--format', 'pdf']))
  assert.throws(() => parseRender(['post', '--scale', '4']))
  assert.throws(() => parseRender(['post', '--format', 'jpg', '--transparent']))
})
test('PDF adds bleed on each edge at physical size', () => {
  const a5 = { unit: 'mm', size: [148, 210], ppi: 300 }
  assert.deepEqual(pageSize(a5, 3), [154, 216])
  assert.deepEqual(pageSize({ unit: 'px', size: [96, 192] }, 0), [25.4, 50.8])
  assert.throws(() => pageSize(a5, -1))
})
