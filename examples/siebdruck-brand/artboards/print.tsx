import { defineArtboard } from 'siebdruck'
import { backgrounds, Paper, PrintMark, type Props } from '../shared/Logo'

export const config = defineArtboard<Props>({
  title: 'Print mark',
  size: [512, 512],
  unit: 'px',
  ...backgrounds,
})

export default function PrintBoard(props: Props) {
  return (
    <Paper {...props}>
      <PrintMark size={512} />
    </Paper>
  )
}
