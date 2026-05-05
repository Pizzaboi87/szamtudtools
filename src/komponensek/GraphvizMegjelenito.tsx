import { useEffect, useMemo, useRef, useState, type PointerEventHandler } from 'react'
import type { Viz } from '@viz-js/viz'

let vizPromise: Promise<Viz> | null = null
const BASE_VIEW_SCALE = 0.9
const DEFAULT_BASE_VIEW_OFFSET_Y = -24

// Ez a segédfüggvény lustán tölti be a Graphviz motort, csak amikor tényleg kell.
const getViz = async (): Promise<Viz> => {
  if (!vizPromise) {
    vizPromise = import('@viz-js/viz').then((mod) => mod.instance())
  }

  return vizPromise
}

// Ez a közös renderer DOT szövegből készít SVG-t a böngészőben.
export function GraphvizMegjelenito({
  dot,
  ariaLabel,
  baseOffsetY = DEFAULT_BASE_VIEW_OFFSET_Y,
}: {
  dot: string
  ariaLabel: string
  baseOffsetY?: number
}) {
  const [svgMarkup, setSvgMarkup] = useState('')
  const [hiba, setHiba] = useState('')
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [stageSize, setStageSize] = useState({ width: 1, height: 1 })
  const stageRef = useRef<HTMLDivElement | null>(null)

  const dragState = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number } | null>(null)

  // Ugyanarra a DOT-ra ugyanazt az értéket adjuk vissza, hogy ne rendereljünk feleslegesen.
  const normalizedDot = useMemo(() => dot.trim(), [dot])

  useEffect(() => {
    let cancelled = false

    const render = async () => {
      try {
        const viz = await getViz()
        const svgElement = viz.renderSVGElement(normalizedDot)
        svgElement.setAttribute('preserveAspectRatio', 'xMidYMid meet')
        svgElement.setAttribute('width', '100%')
        svgElement.setAttribute('height', '100%')

        if (!cancelled) {
          setSvgMarkup(svgElement.outerHTML)
          setHiba('')
          setZoom(1)
          setOffset({ x: 0, y: 0 })
        }
      } catch (error) {
        if (!cancelled) {
          const uzenet = error instanceof Error ? error.message : 'Ismeretlen Graphviz hiba.'
          setHiba(uzenet)
          setSvgMarkup('')
        }
      }
    }

    render()

    return () => {
      cancelled = true
    }
  }, [normalizedDot])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) {
      return
    }

    const update = () => {
      setStageSize({
        width: Math.max(1, stage.clientWidth),
        height: Math.max(1, stage.clientHeight),
      })
    }

    update()

    const observer = new ResizeObserver(() => update())
    observer.observe(stage)

    return () => observer.disconnect()
  }, [])

  const effectiveScale = zoom * BASE_VIEW_SCALE

  const clampZoom = (value: number) => Math.max(0.35, Math.min(4, value))

  const clampOffset = (value: { x: number; y: number }) => {
    return value
  }

  const zoomIn = () => {
    setZoom((prev) => clampZoom(prev * 1.15))
  }

  const zoomOut = () => {
    setZoom((prev) => clampZoom(prev / 1.15))
  }

  const resetView = () => {
    setZoom(1)
    setOffset({ x: 0, y: 0 })
  }

  useEffect(() => {
    setOffset((prev) => clampOffset(prev))
  }, [zoom, stageSize.width, stageSize.height])

  const onPointerDown: PointerEventHandler<HTMLDivElement> = (event) => {
    if (event.button !== 0) {
      return
    }

    dragState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
    }
    setDragging(true)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove: PointerEventHandler<HTMLDivElement> = (event) => {
    const state = dragState.current

    if (!state || state.pointerId !== event.pointerId) {
      return
    }

    const dx = event.clientX - state.startX
    const dy = event.clientY - state.startY

    setOffset(clampOffset({ x: state.originX + dx, y: state.originY + dy }))
  }

  const onPointerUp: PointerEventHandler<HTMLDivElement> = (event) => {
    const state = dragState.current

    if (!state || state.pointerId !== event.pointerId) {
      return
    }

    dragState.current = null
    setDragging(false)
    event.currentTarget.releasePointerCapture(event.pointerId)
  }

  return (
    <div className="abra-kartya">
      <div
        ref={stageRef}
        className={`viz-stage viz-graphviz ${dragging ? 'is-dragging' : ''}`}
        role="img"
        aria-label={ariaLabel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="viz-toolbar" onPointerDown={(event) => event.stopPropagation()}>
          <button type="button" className="viz-tool-gomb" onClick={zoomOut} aria-label="Kicsinyítés">
            −
          </button>
          <button type="button" className="viz-tool-gomb" onClick={zoomIn} aria-label="Nagyítás">
            +
          </button>
          <button type="button" className="viz-tool-gomb viz-tool-reset" onClick={resetView}>
            Reset
          </button>
          <span className="viz-zoom-label">{Math.round(zoom * 100)}%</span>
        </div>

        {hiba ? <p className="hiba-doboz">Graphviz render hiba: {hiba}</p> : null}
        {!hiba && svgMarkup ? (
          <div className="viz-graphviz-pan">
            <div
              className="viz-graphviz-svg"
              style={{
                transform: `translate(${offset.x}px, ${offset.y + baseOffsetY}px) scale(${effectiveScale})`,
              }}
              dangerouslySetInnerHTML={{ __html: svgMarkup }}
            />
          </div>
        ) : null}
      </div>
    </div>
  )
}
