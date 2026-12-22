// Canvas encoders default to 96 dpi. Only rewrite the density, never the pixels.
export async function density(blob: Blob, ppi: number) {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const view = new DataView(bytes.buffer)
  if (blob.type === 'image/jpeg') {
    // Insert APP0 when the encoder omitted JFIF.
    if (view.getUint16(2) !== 0xffe0 || view.getUint32(6) !== 0x4a464946) {
      const header = new Uint8Array([
        255,
        224,
        0,
        16,
        74,
        70,
        73,
        70,
        0,
        1,
        1,
        1,
        ppi >> 8,
        ppi,
        ppi >> 8,
        ppi,
        0,
        0,
      ])
      return new Blob([bytes.slice(0, 2), header, bytes.slice(2)], {
        type: blob.type,
      })
    }
    bytes[13] = 1
    view.setUint16(14, ppi)
    view.setUint16(16, ppi)
    return new Blob([bytes], { type: blob.type })
  }
  const chunk = new Uint8Array(21)
  const fields = new DataView(chunk.buffer)
  fields.setUint32(0, 9)
  fields.setUint32(4, 0x70485973) // pHYs
  fields.setUint32(8, Math.round(ppi / 0.0254))
  fields.setUint32(12, fields.getUint32(8))
  chunk[16] = 1
  let crc = -1
  for (const b of chunk.subarray(4, 17)) {
    crc ^= b
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  fields.setUint32(17, ~crc)
  let offset = 33 // after IHDR
  while (view.getUint32(offset + 4) !== 0x49444154) {
    if (view.getUint32(offset + 4) === 0x70485973) {
      bytes.set(chunk, offset)
      return new Blob([bytes], { type: blob.type })
    }
    offset += 12 + view.getUint32(offset)
  }
  return new Blob([bytes.slice(0, 33), chunk, bytes.slice(33)], {
    type: blob.type,
  })
}
