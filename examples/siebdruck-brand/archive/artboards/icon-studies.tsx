import { defineArtboard } from 'siebdruck'
import { concepts, Logo, Mark, studies } from '../shared/Logo'

type Props = { direction: keyof typeof studies }
export const config = defineArtboard<Props>({
  title: 'Icon studies',
  size: [1200, 660],
  unit: 'px',
  props: { direction: 'brackets' },
  variants: {
    code: { title: 'Code studies', props: { direction: 'code' } },
    print: { title: 'Print studies', props: { direction: 'print' } },
  },
})

export default function Studies({ direction }: Props) {
  return (
    <div className="sd-studies">
      {studies[direction].map((mark, i) => (
        <div className="sd-identity" key={mark}>
          <div className="label">
            0{i + 1} / {concepts[mark]}
          </div>
          <Mark mark={mark} size={168} />
          <Logo mark={mark} />
          <div className="sd-identity dark">
            <Logo mark={mark} />
            <div className="sizes">
              {[16, 24, 32].map((size) => (
                <Mark key={size} mark={mark} size={size} />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
