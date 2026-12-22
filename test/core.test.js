import assert from 'node:assert/strict'
import test from 'node:test'
import { defineArtboard, dimensions } from '../dist/index.js'
import { density } from '../dist/export/density.js'

test('physical output uses original dimensions without rounding layout', () => {
  const a5 = defineArtboard({
    title: 'Flyer',
    unit: 'mm',
    size: [148, 210],
    ppi: 300,
  })
  assert.deepEqual(dimensions(a5, 3).pixels, [1748, 2480])
  assert.deepEqual(dimensions({ ...a5, unit: 'in', size: [1.5, 2] }), {
    width: 144,
    height: 192,
    pixels: [450, 600],
  })
})
test('screen scale only affects output', () => {
  const board = defineArtboard({
    title: 'Screen',
    unit: 'px',
    size: [360, 480],
  })
  assert.deepEqual(dimensions(board, 3), {
    width: 360,
    height: 480,
    pixels: [1080, 1440],
  })
  assert.throws(() => defineArtboard({ ...board, unit: 'mm' }))
})
test('PNG pHYs insertion and replacement', async () => {
  const source = new Blob(
    [
      Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        'base64',
      ),
    ],
    { type: 'image/png' },
  )
  const output = await density(await density(source, 96), 300)
  const bytes = Buffer.from(await output.arrayBuffer())
  assert.equal(bytes.length, source.size + 21)
  assert.equal(
    bytes.subarray(37, 50).toString('hex'),
    '7048597300002e2300002e2301',
  )
})
test('JPEG JFIF insert and update', async () => {
  const source = new Blob([Buffer.from('ffd8ffdb0004', 'hex')], {
    type: 'image/jpeg',
  })
  const output = await density(await density(source, 96), 300)
  const bytes = Buffer.from(await output.arrayBuffer())
  assert.equal(bytes.length, source.size + 18)
  assert.equal(bytes.subarray(13, 18).toString('hex'), '01012c012c')
})
