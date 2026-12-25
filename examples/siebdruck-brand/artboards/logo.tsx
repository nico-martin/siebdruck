import { defineArtboard } from 'siebdruck'
import { backgrounds, Logo, Paper, type Props } from '../shared/Logo'

export const config = defineArtboard<Props>({
  title: 'Logo',
  size: [1600, 480],
  unit: 'px',
  ...backgrounds,
})

export default function LogoBoard(props: Props) {
  return (
    <Paper {...props}>
      <Logo size={194} />
    </Paper>
  )
}
