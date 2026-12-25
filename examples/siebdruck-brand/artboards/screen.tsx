import { defineArtboard } from 'siebdruck'
import { backgrounds, Paper, ScreenMark, type Props } from '../shared/Logo'

export const config = defineArtboard<Props>({
  title: 'Screen mark',
  size: [512, 512],
  unit: 'px',
  ...backgrounds,
})

export default function ScreenBoard(props: Props) {
  return (
    <Paper {...props}>
      <ScreenMark size={512} />
    </Paper>
  )
}
