import { useId } from 'react'

/*
 * One s, two marks, on a 24 × 24 grid. Both use the same offset: 3 units right and down.
 * ScreenMark: the screen with its opening, lifted off the print.
 * PrintMark: the print that comes off it, in two inks.
 */
const S =
  'M17 8C16.2 5.6 14.3 4.3 11.8 4.3C8.9 4.3 6.9 5.8 6.9 8C6.9 12.8 17.2 10.9 17.2 15.9C17.2 18.3 15 19.8 12 19.8C9.2 19.8 7.1 18.5 6.3 16.1'
const IN_SCREEN = 'translate(1.805 1.583) scale(.74)'

const SCREEN = 'var(--sd-logo-screen, #3b2a8c)'
const INK = 'var(--sd-logo-ink, #f5c842)'
const SQUEEGEE = 'var(--sd-logo-squeegee, #7c82e8)'

const line = {
  d: S,
  fill: 'none',
  strokeWidth: 4.6,
  strokeLinecap: 'round',
} as const

export interface MarkProps {
  /** Width and height in px. */
  size?: number
  /** Leave out when the name stands next to the mark. */
  title?: string
  className?: string
}

const svgProps = ({ size = 24, title, className }: MarkProps) => ({
  viewBox: '0 0 24 24',
  width: size,
  height: size,
  className,
  ...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true }),
})

/** For app icons, avatars and large graphics. */
export function ScreenMark(props: MarkProps) {
  return (
    <svg {...svgProps(props)}>
      <rect x="4" y="4" width="19" height="19" rx="5" fill={INK} />
      <rect x="1" y="1" width="19" height="19" rx="5" fill={SCREEN} />
      <path {...line} transform={IN_SCREEN} stroke={INK} />
    </svg>
  )
}

/** The everyday logo: app bar, favicon, next to the name. */
export function PrintMark(props: MarkProps) {
  return (
    <svg {...svgProps(props)}>
      <path {...line} transform="translate(1.5 1.5)" stroke={INK} />
      <path {...line} transform="translate(-1.5 -1.5)" stroke={SCREEN} />
    </svg>
  )
}

/** Mark and wordmark. Needs JetBrains Mono 800. */
export function Logo({
  size = 20,
  className,
}: {
  size?: number
  className?: string
}) {
  return (
    <span
      className={className}
      style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.4 }}
    >
      <PrintMark size={Math.round(size * 1.3)} />
      <span
        style={{
          font: `800 ${size}px/1 var(--sd-font-mono, 'JetBrains Mono', monospace)`,
          letterSpacing: '-0.06em',
          color: 'var(--sd-logo-text, #3b2a8c)',
        }}
      >
        siebdruck
      </span>
    </span>
  )
}

/**
 * The squeegee pulls ink through the screen, then the print slides out from under it.
 * Needs loader.css; without it you get the still logo. It comes to rest on the ScreenMark,
 * so swapping the two when the work is done doesn't jump.
 */
export function PrintLoader({
  size = 24,
  className,
}: Omit<MarkProps, 'title'>) {
  const id = useId()
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={`sd-loader ${className ?? ''}`.trim()}
      aria-hidden="true"
    >
      <mask
        id={`${id}hole`}
        maskUnits="userSpaceOnUse"
        x="-8"
        y="-8"
        width="40"
        height="40"
      >
        <rect x="-8" y="-8" width="40" height="40" fill="#fff" />
        <path {...line} transform={IN_SCREEN} stroke="#000" />
      </mask>
      <mask
        id={`${id}s`}
        maskUnits="userSpaceOnUse"
        x="-8"
        y="-8"
        width="40"
        height="40"
      >
        <path {...line} strokeWidth={4.8} transform={IN_SCREEN} stroke="#fff" />
      </mask>
      <rect
        className="sd-loader-sheet"
        x="4"
        y="4"
        width="19"
        height="19"
        rx="5"
        fill={INK}
      />
      <g className="sd-loader-screen">
        <g mask={`url(#${id}s)`}>
          <rect
            className="sd-loader-ink"
            x="-4"
            y="-4"
            width="32"
            height="25"
            fill={INK}
          />
        </g>
        <rect
          x="1"
          y="1"
          width="19"
          height="19"
          rx="5"
          fill={SCREEN}
          mask={`url(#${id}hole)`}
        />
      </g>
      <rect
        className="sd-loader-squeegee"
        x="1.5"
        y="1.5"
        width="21"
        height="3.2"
        rx="1.6"
        fill={SQUEEGEE}
        opacity={0}
      />
    </svg>
  )
}
