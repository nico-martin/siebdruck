import type { ReactNode } from 'react'
import './brand.css'

// Use the same paths and wordmark as the studio.
export {
  Logo,
  PrintMark,
  ScreenMark,
  PrintLoader,
} from '../../../src/studio/brand/Logo'

export type Props = { background: 'light' | 'dark' | 'yellow' }
export const backgrounds = {
  props: { background: 'light' },
  variants: {
    dark: { title: 'On dark', props: { background: 'dark' } },
    yellow: { title: 'On yellow', props: { background: 'yellow' } },
  },
} as const

export function Paper({
  background,
  children,
}: Props & { children: ReactNode }) {
  return (
    <div className="sd-paper" data-theme={background}>
      {children}
    </div>
  )
}
