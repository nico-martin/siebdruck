import test from 'node:test'
import assert from 'node:assert/strict'
import { areaBounds, defineArtboard, expandArtboard } from '../dist/index.js'
import {
  youtubeCover,
  printMargin,
  instagramStory,
  instagramPost,
} from '../dist/presets.js'
import { parseRender } from '../dist/cli/render.js'

test('safe areas support centered and offset positions in board units', () => {
  const mobile = areaBounds(youtubeCover, youtubeCover.safeAreas[0])
  assert.equal(mobile.x * 2560, 507)
  assert.ok(Math.abs(mobile.y * 1440 - 508.5) < 1e-9)
  assert.deepEqual(
    areaBounds({ size: [100, 200] }, { size: [50, 100], position: [20, 10] }),
    { x: 0.2, y: 0.05, w: 0.5, h: 0.5 },
  )
  assert.deepEqual(printMargin([148, 210], 5).size, [138, 200])
  assert.throws(() => printMargin([148, 210], 74))
  assert.throws(() =>
    defineArtboard({
      ...youtubeCover,
      safeAreas: [{ name: 'bad', size: [2561, 1440] }],
    }),
  )
})
test('variants override crops and inherit export settings', () => {
  const presets = [{ format: 'webp', scale: 2 }]
  const [, story] = expandArtboard('post', {
    ...instagramPost,
    exports: presets,
    variants: { story: instagramStory },
  })
  assert.deepEqual(story.config.safeAreas, instagramStory.safeAreas)
  assert.deepEqual(story.config.exports, presets)
})
test('presets are unambiguous and cannot be mixed with flags or batch export', () => {
  const preset = { name: 'Web', format: 'jpg' }
  assert.equal(parseRender(['post', '--preset', 'Web']).preset, 'Web')
  assert.throws(() => parseRender(['post', '--preset', 'Web', '--scale=2']))
  assert.throws(() => parseRender(['--all']))
  assert.throws(() =>
    defineArtboard({ ...instagramPost, exports: [preset, preset] }),
  )
  assert.throws(() =>
    defineArtboard({
      ...instagramPost,
      exports: [{ ...preset, transparent: true }],
    }),
  )
})
test('defaultVariant selects a named design without an extra original', () => {
  const base = {
    ...instagramPost,
    defaultVariant: 'second',
    props: { accent: 'red' },
    variants: {
      first: { props: { name: 'A' } },
      second: { props: { name: 'B' } },
    },
  }
  const boards = expandArtboard('speakers', base)
  assert.deepEqual(
    boards.map((b) => b.id),
    ['speakers@second', 'speakers@first'],
  )
  assert.deepEqual(boards[0].config.props, { accent: 'red', name: 'B' })
  assert.throws(
    () => defineArtboard({ ...base, defaultVariant: 'missing' }),
    /Unknown default variant/,
  )
})
