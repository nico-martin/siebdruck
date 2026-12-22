import type { SafeArea } from './index.js'

function centered(name: string, w: number, h: number): SafeArea {
  return { name, size: [w, h], position: 'center' }
}
function cover(
  title: string,
  width: number,
  height: number,
  ...safeAreas: SafeArea[]
) {
  return {
    title,
    size: [width, height] as const,
    unit: 'px' as const,
    safeAreas,
  }
}
export const youtubeCover = cover(
  'YouTube Cover',
  2560,
  1440,
  centered('Mobile', 1546, 423),
  centered('Tablet', 1855, 423),
  centered('Desktop', 2560, 423),
)
export const linkedinHeader = cover('LinkedIn Header', 1584, 396, {
  name: 'Text area',
  size: [1090, 300],
  position: [414, 48],
})
export const xHeader = cover(
  'X Header',
  1500,
  500,
  centered('Center crop', 1500, 380),
  { name: 'Text area', size: [1020, 360], position: [410, 70] },
)
export const instagramStory = cover(
  'Instagram Story',
  1080,
  1920,
  centered('Content', 1080, 1420),
)
export const instagramPost = cover(
  'Instagram Post',
  1080,
  1350,
  centered('Square crop', 1080, 1080),
)
export function printMargin(
  size: readonly [number, number],
  margin: number,
): SafeArea {
  if (!Number.isFinite(margin) || margin < 0 || 2 * margin >= Math.min(...size))
    throw Error('Invalid print margin')
  return centered('Print margin', size[0] - margin * 2, size[1] - margin * 2)
}
