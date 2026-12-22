import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronUp, Grid3X3 } from 'lucide-react'

const defaults = { columns: 4, rows: 4, opacity: 45 }
const presets = [
  [3, 3],
  [4, 4],
  [8, 8],
  [16, 9],
]
const storageKey = 'siebdruck.grid'

function loadGrid() {
  const saved = localStorage.getItem(storageKey)?.split(',').map(Number) ?? []
  const [columns, rows, opacity, visible] = saved
  const valid =
    saved.length === 4 &&
    saved.every(Number.isInteger) &&
    columns >= 1 &&
    columns <= 32 &&
    rows >= 1 &&
    rows <= 32 &&
    opacity >= 5 &&
    opacity <= 100
  return valid
    ? { columns, rows, opacity, visible: !!visible }
    : { ...defaults, visible: false }
}

function divisions(count: number, length: number) {
  return Array.from({ length: count - 1 }, (_, i) =>
    Math.round((length * (i + 1)) / count),
  )
}

type Props = { space: HTMLElement; width: number; height: number }

export function Grid({ space, width, height }: Props) {
  const [grid, setGrid] = useState(loadGrid)
  const [open, setOpen] = useState(false)
  const controls = useRef<HTMLDivElement>(null)
  const { visible, columns, rows, opacity } = grid
  function toggle() {
    setGrid((current) => ({ ...current, visible: !current.visible }))
    setOpen(false)
  }
  function update(settings: Partial<typeof defaults>) {
    setGrid((current) => ({ ...current, ...settings, visible: true }))
  }
  useEffect(() => {
    localStorage.setItem(
      storageKey,
      [columns, rows, opacity, Number(visible)].join(','),
    )
  }, [columns, rows, opacity, visible])
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
      if (
        event.key !== 'g' ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return
      const target = event.composedPath()[0]
      if (target instanceof Element && target.closest('dialog')) return
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.matches('textarea,select,input:not([type=range])'))
      )
        return
      toggle()
    }
    function dismiss(event: PointerEvent) {
      if (controls.current && !event.composedPath().includes(controls.current))
        setOpen(false)
    }
    window.addEventListener('keydown', keydown)
    window.addEventListener('pointerdown', dismiss, true)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('pointerdown', dismiss, true)
    }
  }, [])

  // The overlay shares the paper's scroll space, outside the exported node.
  const path = [
    ...divisions(columns, width).map((x) => `M${x} 0V${height}`),
    ...divisions(rows, height).map((y) => `M0 ${y}H${width}`),
  ].join(' ')
  return (
    <div ref={controls} className="grid-controls">
      <button
        title="Grid (G)"
        aria-label="Grid"
        aria-keyshortcuts="g"
        aria-pressed={visible}
        onClick={toggle}
      >
        <Grid3X3 />
      </button>
      <button
        className="grid-options"
        title="Grid settings"
        aria-label="Grid settings"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <ChevronUp />
      </button>
      {open && (
        <div className="grid-settings" role="group" aria-label="Grid settings">
          <div className="row">
            <strong>Grid</strong>
            <small>G</small>
          </div>
          <div className="formats">
            {presets.map(([x, y]) => (
              <button
                key={x}
                aria-pressed={columns === x && rows === y}
                onClick={() => update({ columns: x, rows: y })}
              >
                {x}×{y}
              </button>
            ))}
          </div>
          {(['columns', 'rows', 'opacity'] as const).map((key) => {
            const name = key[0].toUpperCase() + key.slice(1)
            const alpha = key === 'opacity'
            return (
              <label key={key}>
                {name}
                <input
                  type="range"
                  aria-label={name}
                  min={alpha ? 5 : 1}
                  max={alpha ? 100 : 32}
                  step={alpha ? 5 : 1}
                  value={grid[key]}
                  onChange={(event) =>
                    update({ [key]: event.target.valueAsNumber })
                  }
                />
                <b>
                  {grid[key]}
                  {alpha ? '%' : ''}
                </b>
              </label>
            )
          })}
        </div>
      )}
      {visible &&
        createPortal(
          <svg
            aria-hidden="true"
            data-siebdruck-grid=""
            style={{
              position: 'absolute',
              width,
              height,
              pointerEvents: 'none',
              zIndex: 1,
              opacity: opacity / 100,
              overflow: 'hidden',
              shapeRendering: 'crispEdges',
            }}
          >
            <path
              d={path}
              fill="none"
              stroke="black"
              strokeOpacity=".75"
              transform="translate(1 1)"
            />
            <path d={path} fill="none" stroke="white" />
          </svg>,
          space,
        )}
    </div>
  )
}
