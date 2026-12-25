import { defineArtboard } from 'siebdruck'
import { alternatives, Logo, type Concept } from '../shared/Logo'

type Props = { dark: boolean; mark?: Concept }

export const config = defineArtboard<Props>({
  title: 'Logo',
  size: [1600, 480],
  unit: 'px',
  props: { dark: false },
  variants: {
    ...alternatives,
    dark: { title: 'Dark background', props: { dark: true } },
  },
})

export default function LogoBoard({ dark, mark }: Props) {
  return (
    <div className={dark ? 'sd-identity dark' : 'sd-identity'}>
      <Logo mark={mark} />
    </div>
  )
}
