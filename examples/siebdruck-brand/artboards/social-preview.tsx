import { defineArtboard } from 'siebdruck'
import { Logo, Paper, type Props } from '../shared/Logo'

export const config = defineArtboard<Props>({
  title: 'Social preview',
  size: [1200, 630],
  unit: 'px',
  props: { background: 'light' },
  variants: { dark: { title: 'On dark', props: { background: 'dark' } } },
  safeAreas: [{ name: 'Content', size: [1080, 510] }],
})

export default function SocialPreview(props: Props) {
  return (
    <Paper {...props}>
      <div className="sd-social">
        <Logo size={134} />
      </div>
    </Paper>
  )
}
