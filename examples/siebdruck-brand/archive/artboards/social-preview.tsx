import { defineArtboard } from 'siebdruck'
import { alternatives, Logo, type Concept } from '../shared/Logo'

export const config = defineArtboard<{ mark?: Concept }>({
  title: 'Social preview',
  size: [1200, 630],
  unit: 'px',
  variants: alternatives,
  safeAreas: [{ name: 'Content', size: [1080, 510] }],
})

export default function SocialPreview({ mark }: { mark?: Concept }) {
  return (
    <div className="sd-identity preview">
      <Logo mark={mark} />
    </div>
  )
}
