import { useEffect, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  Copy,
  Check,
  ScanSearch,
  Ruler,
  Pipette,
  Scan,
  MousePointer2,
} from 'lucide-react'
import { areaBounds, dimensions, type Artboard } from '../index.js'
import { describe } from './inspect.js'
import { renderArtboard, renderCanvas } from '../export/index.js'

export type Tool = 'select' | 'inspect' | 'measure' | 'color' | 'snapshot'
type Point = { x: number; y: number }
type ElementInfo = ReturnType<typeof describe>
export type Reading = {
  info?: ElementInfo
  value?: string
  color?: string
  error?: string
  status?: string
}
function SnapshotIcon() {
  return (
    <Scan aria-hidden="true" style={{ width: 20, height: 20 }}>
      <path d="M7 9h2l1.5-2h3L15 9h2a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 17 17H7a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 7 9Z" />
      <circle cx="12" cy="12.75" r="2" />
    </Scan>
  )
}

export const tools = [
  ['select', 'Preview (V)', MousePointer2],
  ['inspect', 'Inspect element (I)', ScanSearch],
  ['measure', 'Measure (M)', Ruler],
  ['color', 'Pick color (C)', Pipette],
  ['snapshot', 'Snapshot area (S)', SnapshotIcon],
] as const

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [status, setStatus] = useState('')
  return (
    <button
      className="copy"
      title={text}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setStatus('Copied')
        } catch {
          setStatus('Copy failed')
        }
        setTimeout(() => setStatus(''), 1600)
      }}
    >
      {status === 'Copied' ? <Check /> : <Copy />}
      {status || label}
    </button>
  )
}

function ColorSample({ color }: { color: string }) {
  const [status, setStatus] = useState('')
  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(''), 1600)
    return () => clearTimeout(timer)
  }, [status])
  return (
    <button
      className="color-sample"
      title={`Copy ${color}`}
      aria-label={`Copy HEX ${color}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(color)
          setStatus('Copied')
        } catch {
          setStatus('Copy failed')
        }
      }}
    >
      <span
        className="chip"
        style={{
          background: `linear-gradient(${color}, ${color}), ${checker}`,
        }}
      />
      <b>{color}</b>
      <span aria-live="polite">
        {status === 'Copied' ? <Check /> : <Copy />}
        {status || 'Copy'}
      </span>
    </button>
  )
}

export function ToolInfo({
  id,
  tool,
  reading,
}: {
  id: string
  tool: Tool
  reading: Reading
}) {
  const { info, value, color, error } = reading
  const name = tools.find(([key]) => tool === key)![1].split(' (')[0]
  const file = `artboards/${id.split('@')[0]}.tsx`
  return (
    <section className="tool-info">
      <strong>{name}</strong>
      {tool === 'snapshot' ? (
        <p role="status">
          {error ||
            reading.status ||
            'Drag a box over the artwork. Release to copy it as a PNG.'}
        </p>
      ) : error ? (
        <p>{error}</p>
      ) : info ? (
        <div>
          <code>{info.element}</code>
          {info.text && <div className="excerpt">{info.text}</div>}
          <p>
            Position{' '}
            <b>
              {info.x}, {info.y} {info.unit}
            </b>
          </p>
          <p>
            Size{' '}
            <b>
              {info.width} × {info.height} {info.unit}
            </b>
          </p>
          <p>
            Font <b>{info.font.split(',')[0]}</b>
          </p>
          <p>
            Type{' '}
            <b>
              {info.fontSize} / {info.weight}
            </b>
          </p>
          <p>
            Color <b>{info.color}</b>
          </p>
          <p>
            Padding <b>{info.padding || '—'}</b>
          </p>
          <p>
            Margin <b>{info.margin || '—'}</b>
          </p>
          <p>
            Gap <b>{info.gap || '—'}</b>
          </p>
          <CopyButton
            label="Copy for agent"
            text={`${file} (${id})\n${JSON.stringify(info, null, 2)}`}
          />
        </div>
      ) : color ? (
        <ColorSample key={color} color={color} />
      ) : value ? (
        <>
          <p>
            <b>{value}</b>
          </p>
          <CopyButton label="Copy measurement" text={value} />
        </>
      ) : (
        <p>
          {tool === 'inspect'
            ? 'Hover over an element. Click to pin or unpin it.'
            : tool === 'measure'
              ? 'Drag across the artwork to measure a distance.'
              : 'Click a pixel to sample its HEX value.'}
        </p>
      )}
    </section>
  )
}

export const checker =
  'repeating-conic-gradient(#ddd 0% 25%, white 0% 50%) 0 0 / 24px 24px'
export function ViewSettings({
  config,
  background,
  setBackground,
  area,
  setArea,
}: {
  config: Artboard
  background: string
  setBackground: (color: string) => void
  area: number
  setArea: (area: number) => void
}) {
  return (
    <section className="view-settings">
      <div className="row">
        <span>Background</span>
        <div className="swatches">
          {Object.entries({
            White: '#ffffff',
            Black: '#000000',
            Checkerboard: checker,
          }).map(([name, color]) => (
            <button
              key={name}
              title={name}
              aria-label={name}
              aria-pressed={color === background}
              onClick={() => setBackground(color)}
              style={{ background: color }}
            />
          ))}
          <input
            type="color"
            title="Custom background"
            aria-label="Custom background"
            value={background === checker ? '#80d1c4' : background}
            onChange={(e) => setBackground(e.target.value)}
          />
        </div>
      </div>
      {!!config.safeAreas?.length && (
        <label>
          Safe area
          <select
            aria-label="Safe area"
            value={area}
            onChange={(e) => setArea(+e.target.value)}
          >
            <option value={-1}>Off</option>
            {config.safeAreas.map((a, i) => (
              <option key={i} value={i}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {config.safeAreas?.[area] && (
        <p>
          Visible size{' '}
          <b>
            {config.safeAreas[area].size.join(' × ')} {config.unit}
          </b>
        </p>
      )}
    </section>
  )
}

async function sample(id: string, config: Artboard, point: Point) {
  const blob = await renderArtboard(id, {
    config,
    format: 'png',
    scale: 1,
    quality: 100,
    transparent: true,
  })
  const image = await createImageBitmap(blob)
  try {
    const ctx = document.createElement('canvas').getContext('2d')!
    const x = Math.min(image.width - 1, Math.floor(point.x * image.width)),
      y = Math.min(image.height - 1, Math.floor(point.y * image.height))
    ctx.drawImage(image, x, y, 1, 1, 0, 0, 1, 1)
    const rgba = ctx.getImageData(0, 0, 1, 1).data
    return (
      '#' +
      Array.from(rgba.slice(0, rgba[3] === 255 ? 3 : 4), (v) =>
        v.toString(16).padStart(2, '0'),
      )
        .join('')
        .toUpperCase()
    )
  } finally {
    image.close()
  }
}

type Box = { start: Point; end: Point }
function bounds({ start, end }: Box, width: number, height: number) {
  const x = Math.round(Math.min(start.x, end.x) * width)
  const y = Math.round(Math.min(start.y, end.y) * height)
  return {
    x,
    y,
    width: Math.round(Math.max(start.x, end.x) * width) - x,
    height: Math.round(Math.max(start.y, end.y) * height) - y,
  }
}

async function regionPNG(
  id: string,
  config: Artboard,
  rect: ReturnType<typeof bounds>,
) {
  const source = await renderCanvas(id, {
    config,
    format: 'png',
    scale: 1,
    transparent: false,
  })
  const canvas = document.createElement('canvas')
  const { x, y, width, height } = rect
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Cannot create screenshot.')
  ctx.drawImage(source, x, y, width, height, 0, 0, width, height)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error('Could not encode PNG.'))),
      'image/png',
    ),
  )
}

type OverlayProps = {
  space: HTMLElement
  id: string
  config: Artboard
  tool: Tool
  area: number
  width: number
  height: number
  report: (reading: Reading) => void
}
export function Overlay({
  space,
  id,
  config,
  tool,
  area,
  width,
  height,
  report,
}: OverlayProps) {
  const [pinned, pin] = useState(false)
  const [info, setInfo] = useState<ElementInfo>()
  const [line, setLine] = useState<Box>()
  const [selection, setSelection] = useState<Box>()
  const rect = selection && bounds(selection, width, height)
  const [busy, setBusy] = useState(false)
  const [w, h] = config.size
  const safe = config.safeAreas?.[area]
  const crop = safe && areaBounds(config, safe)
  function point(e: PointerEvent) {
    const box = e.currentTarget.getBoundingClientRect()
    const clamp = (v: number) => Math.max(0, Math.min(1, v))
    return {
      x: clamp((e.clientX - box.left) / box.width),
      y: clamp((e.clientY - box.top) / box.height),
    }
  }
  function inspect(e: PointerEvent) {
    const root = document.getElementById('siebdruck-' + id)!
    const target = document
      .elementsFromPoint(e.clientX, e.clientY)
      .find((el) => root.contains(el))
    if (!target) return
    const info = describe(target, root, config)
    setInfo(info)
    report({ info })
  }
  function measure(start: Point, end: Point) {
    setLine({ start, end })
    const x = (end.x - start.x) * w,
      y = (end.y - start.y) * h
    const fmt = (n: number) => Number(n.toFixed(config.unit === 'px' ? 1 : 2))
    report({
      value: `${fmt(Math.hypot(x, y))} ${config.unit} · Δx ${fmt(x)}, Δy ${fmt(y)}`,
    })
  }
  const [active] = useState(() => ({ current: true }))
  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [active])
  async function copySelection(box: Box) {
    setSelection(undefined)
    const region = bounds(box, ...dimensions(config).pixels)
    if (!region.width || !region.height) return
    if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
      report({
        error:
          'Image copying requires a supported browser on localhost or HTTPS.',
      })
      return
    }
    setBusy(true)
    report({ status: 'Copying selection…' })
    try {
      // Start the clipboard write during the pointer gesture, before rendering finishes.
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': regionPNG(id, config, region) }),
      ])
      if (active.current)
        report({
          status: `Copied ${region.width} × ${region.height} px to clipboard.`,
        })
    } catch (error) {
      if (active.current)
        report({
          error:
            error instanceof DOMException && error.name === 'NotAllowedError'
              ? 'Allow clipboard access and try again.'
              : `Could not copy selection: ${error}`,
        })
    } finally {
      setBusy(false)
    }
  }
  async function down(e: PointerEvent) {
    if (e.button !== 0) return
    if (tool === 'snapshot' && e.isPrimary && !busy) {
      e.currentTarget.setPointerCapture(e.pointerId)
      const start = point(e)
      setSelection({ start, end: start })
      report({})
    } else if (tool === 'inspect') {
      inspect(e)
      pin(!pinned)
    } else if (tool === 'measure') {
      e.currentTarget.setPointerCapture(e.pointerId)
      measure(point(e), point(e))
    } else if (tool === 'color' && !busy) {
      setBusy(true)
      try {
        const color = await sample(id, config, point(e))
        if (!active.current) return
        report({ color })
      } catch (e) {
        if (active.current) report({ error: String(e) })
      } finally {
        setBusy(false)
      }
    }
  }
  if (!crop && tool === 'select') return null
  return createPortal(
    <div
      data-siebdruck-tool={tool}
      style={{
        position: 'absolute',
        width,
        height,
        overflow: 'hidden',
        zIndex: 2,
        pointerEvents: tool === 'select' ? 'none' : 'auto',
        cursor: busy ? 'wait' : 'crosshair',
        touchAction: 'none',
        userSelect: 'none',
      }}
      onPointerDown={down}
      onPointerMove={(e) => {
        if (selection && e.currentTarget.hasPointerCapture(e.pointerId))
          setSelection({ start: selection.start, end: point(e) })
        if (tool === 'inspect' && !pinned) inspect(e)
        if (line && e.currentTarget.hasPointerCapture(e.pointerId))
          measure(line.start, point(e))
      }}
      onPointerUp={(e) => {
        if (selection && e.currentTarget.hasPointerCapture(e.pointerId))
          void copySelection({ start: selection.start, end: point(e) })
        if (line) measure(line.start, point(e))
      }}
      onLostPointerCapture={(e) => {
        if (e.isPrimary) setSelection(undefined)
      }}
    >
      <svg
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          pointerEvents: 'none',
        }}
      >
        {crop && (
          <>
            <path
              d={`M0 0H${width}V${height}H0Z M${crop.x * width} ${crop.y * height}h${crop.w * width}v${crop.h * height}h${-crop.w * width}Z`}
              fill="#040b18"
              fillOpacity=".65"
              fillRule="evenodd"
            />
            <rect
              x={crop.x * width}
              y={crop.y * height}
              width={crop.w * width}
              height={crop.h * height}
              fill="none"
              stroke="white"
              strokeDasharray="5 4"
            />
          </>
        )}
        {rect && (
          <g fill="none">
            <rect {...rect} stroke="#0009" strokeWidth="3" />
            <rect
              {...rect}
              stroke="white"
              strokeDasharray="6 3"
              fill="#7c82e82b"
            />
          </g>
        )}
        {info && (
          <rect
            x={(info.x / w) * width}
            y={(info.y / h) * height}
            width={(info.width / w) * width}
            height={(info.height / h) * height}
            fill="#7c82e833"
            stroke={pinned ? '#f5c842' : '#7c82e8'}
            strokeWidth="2"
          />
        )}
        {line && (
          <g
            stroke="#f5c842"
            strokeWidth="2"
            fill="black"
            style={{ filter: 'drop-shadow(0 1px 1px black)' }}
          >
            <line
              x1={line.start.x * width}
              x2={line.end.x * width}
              y1={line.start.y * height}
              y2={line.end.y * height}
            />
            {[line.start, line.end].map((p, i) => (
              <circle key={i} cx={p.x * width} cy={p.y * height} r="4" />
            ))}
            <text
              x={Math.max(
                45,
                Math.min(width - 45, ((line.start.x + line.end.x) * width) / 2),
              )}
              y={Math.max(20, ((line.start.y + line.end.y) * height) / 2 - 10)}
              fill="white"
              stroke="black"
              strokeWidth="3"
              paintOrder="stroke"
              textAnchor="middle"
              fontSize="13"
              fontFamily="monospace"
            >
              {Number(
                Math.hypot(
                  (line.end.x - line.start.x) * w,
                  (line.end.y - line.start.y) * h,
                ).toFixed(2),
              )}{' '}
              {config.unit}
            </text>
          </g>
        )}
      </svg>
    </div>,
    space,
  )
}
