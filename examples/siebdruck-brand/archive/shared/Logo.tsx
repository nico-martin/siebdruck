import { Layers } from 'lucide-react'
import './brand.css'

export const concepts = {
  vector: 'Pen nib',
  stack: 'Artboards',
  bloom: 'Bloom',
  spark: 'Code spark',
  compose: 'Prompt to form',
  nib: 'Agent pen',
  stencil: 'Stencil',
  halftone: 'Halftone',
  pull: 'Ink pull',
}
export type Concept = keyof typeof concepts
export const studies = {
  brackets: ['vector', 'stack', 'bloom'],
  code: ['spark', 'compose', 'nib'],
  print: ['stencil', 'halftone', 'pull'],
} as const
const marks = Object.keys(concepts) as Concept[]
export const alternatives = Object.fromEntries(
  marks.map((mark) => [mark, { title: concepts[mark], props: { mark } }]),
)

function Brackets({ children }: { children: React.ReactNode }) {
  return (
    <g transform="translate(16 16) scale(.8)">
      <path
        d="M-11.5-7.5-18 0l6.5 7.5M11.5-7.5 18 0l-6.5 7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {children}
    </g>
  )
}

function Vector() {
  return (
    <Brackets>
      <path d="M-1-12-8 0l3 6H5l3-6-7-12v9a2.6 2.6 0 1 1-2 0Z" />
      <rect x="-5" y="8" width="10" height="4" rx="1.5" />
    </Brackets>
  )
}

function Stack() {
  return (
    <Brackets>
      <path d="M0-11 8-5.5 0 0-8-5.5ZM-8-1 0 4.5 8-1V4L0 9.5-8 4Z" transform="translate(0 .75)" />
    </Brackets>
  )
}

function Bloom() {
  return (
    <Brackets>
      {[0, 90, 180, 270].map(angle => (
        <path key={angle} transform={`rotate(${angle})`} d="M1-1V-9H2A7 7 0 0 1 9-2V-1Z" />
      ))}
    </Brackets>
  )
}

function Spark() {
  return (
    <>
      <path
        d="M8 9 2.5 16 8 23M24 9l5.5 7-5.5 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M16 3C17.6 11 18.6 13.7 24 16 18.6 18.3 17.6 21 16 29 14.4 21 13.4 18.3 8 16 13.4 13.7 14.4 11 16 3Z" />
    </>
  )
}

function Compose() {
  return (
    <>
      <path
        d="m4 6 8 8-8 8"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="23.5" cy="8.5" r="6.5" />
      <path d="M17 18h13v12H17zM14 20v10H4Z" />
    </>
  )
}

function Nib() {
  return (
    <g transform="rotate(45 16 16)">
      <rect x="8" y="1" width="16" height="5" rx="2" />
      <path
        fillRule="evenodd"
        d="M8 8H24L28 20 16 32 4 20ZM16 10C15 15 14 16 9 18 14 19 15 21 16 26 17 21 18 19 23 18 18 16 17 15 16 10Z"
      />
    </g>
  )
}

function Stencil() {
  // Two rotationally symmetric ink shapes, separated by a diagonal bridge.
  const hook = 'M28 3H11a8 8 0 0 0 0 16h1l3-6h-4a2 2 0 0 1 0-4h14Z'
  return (
    <>
      <path d={hook} />
      <path d={hook} transform="rotate(180 16 16)" />
    </>
  )
}

function Halftone() {
  const rows = ['23443', '43100', '24442', '00134', '34432']
  return (
    <>
      {rows.flatMap((row, y) =>
        Array.from(row, (dot, x) =>
          dot === '0' ? null : (
            <circle
              key={`${x}-${y}`}
              cx={4 + 6 * x}
              cy={4 + 6 * y}
              r={Number(dot) * 0.49 + 0.85}
            />
          ),
        ),
      )}
    </>
  )
}

function Pull() {
  return (
    <g transform="rotate(-12 16 16)">
      <path d="M4 12a2 2 0 0 1 2-2h6V6a4 4 0 1 1 8 0v4h6a2 2 0 0 1 2 2v4H4Z" />
      <path d="M4 18h24v3H4zM7 23h21l-4 6H3z" />
    </g>
  )
}

export function Mark({
  mark,
  size = '1.2em',
}: {
  mark?: Concept
  size?: number | string
}) {
  if (!mark) return <Layers size={size} strokeWidth={2.4} />
  const Shape = {
    vector: Vector,
    stack: Stack,
    bloom: Bloom,
    spark: Spark,
    compose: Compose,
    nib: Nib,
    stencil: Stencil,
    halftone: Halftone,
    pull: Pull,
  }[mark]
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
    >
      <Shape />
    </svg>
  )
}

export function Logo({ mark }: { mark?: Concept }) {
  return (
    <div className="lockup">
      <Mark mark={mark} />
      <div>
        <span>Sieb</span>druck
      </div>
    </div>
  )
}
