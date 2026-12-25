import { defineArtboard } from 'siebdruck'
import { Paper, ScreenMark } from '../shared/Logo'
import '../shared/repository-header.css'

type Props = { background: 'yellow' | 'violet' | 'light' | 'dark' }

export const config = defineArtboard<Props>({
  title: 'Repository header',
  size: [1960, 980],
  unit: 'px',
  props: { background: 'yellow' },
  variants: {
    violet: { title: 'Violet', props: { background: 'violet' } },
    white: { title: 'White', props: { background: 'light' } },
    dark: { title: 'Dark', props: { background: 'dark' } },
  },
})

export default function RepositoryHeader({ background }: Props) {
  return (
    <Paper background={background === 'violet' ? 'light' : background}>
      <div className="sd-repo" data-color={background}>
        <div className="wordmark">siebdruck</div>
        <div className="slogan">
          Design with your coding agent.
          <br />
          Export for print and screens.
        </div>
        <div className="credit">
          by <strong><span>nico</span>.dev</strong>
        </div>
        <ScreenMark size={856} />
      </div>
    </Paper>
  )
}
