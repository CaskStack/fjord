import { useEffect, useRef, type MouseEvent } from 'react'
import type { PlotProps } from './types.js'
import { resolve } from './colors.js'

/** The shell provides the keyboard control, live readout and table for this plot. */
export function DenseSparkline({ series, labels, active, select }: PlotProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const cursor = useRef<number | null>(active)
  const refresh = useRef<() => void>(() => {})
  const count = labels.length

  useEffect(() => {
    cursor.current = active
    refresh.current()
  }, [active])

  useEffect(() => {
    const node = canvas.current!
    const ctx = node.getContext('2d')
    const layer = node.ownerDocument.createElement('canvas')
    const lines = layer.getContext('2d')
    if (!ctx || !lines) return

    // Match the SVG export's zero baseline and normalized scale.
    let min = 0
    let max = 0
    for (const row of series) for (const n of row.values) {
      min = Math.min(min, n)
      max = Math.max(max, n)
    }
    const magnitude = Math.max(-min, max) || 1
    const high = max / magnitude || (min === 0 ? 1 : 0)
    const low = min / magnitude
    const x = (i: number) => 8 + (i + .5) * 624 / count
    let inks = series.map(s => s.color)
    const y = (n: number) => 16 + 268 * ((high - n / magnitude) / (high - low))

    // Keep the lines in a separate bitmap so moving the cursor is independent
    // of sample count, including during pointer scrubbing.
    const paint = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, node.width, node.height)
      ctx.drawImage(layer, 0, 0)
      const i = cursor.current
      if (i === null || i < 0 || i >= count) return
      ctx.setTransform(node.width / 640, 0, 0, node.height / 300, 0, 0)
      ctx.strokeStyle = 'currentColor'
      ctx.setLineDash([4, 4])
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(x(i), 16)
      ctx.lineTo(x(i), 284)
      ctx.stroke()
      for (const [j, { values }] of series.entries()) {
        ctx.fillStyle = inks[j]
        ctx.beginPath()
        ctx.arc(x(i), y(values[i]), 6, 0, 2 * Math.PI)
        ctx.fill()
      }
    }
    const resize = () => {
      const ratio = window.devicePixelRatio || 1
      layer.width = node.width = Math.max(1, Math.round(node.clientWidth * ratio))
      layer.height = node.height = Math.max(1, Math.round(node.clientHeight * ratio))
      lines.setTransform(node.width / 640, 0, 0, node.height / 300, 0, 0)
      lines.lineWidth = 4
      lines.lineJoin = lines.lineCap = 'round'
      // Canvas cannot read light-dark(), so resolve each default colour for the current scheme.
      inks = series.map(s => resolve(node, s.color))
      for (const [j, { values }] of series.entries()) {
        lines.strokeStyle = inks[j]
        lines.beginPath()
        lines.moveTo(x(0), y(values[0]))
        for (let i = 1; i < count; i++) lines.lineTo(x(i), y(values[i]))
        lines.stroke()
      }
      paint()
    }
    refresh.current = paint
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(node)
    // Unlike SVG, cached pixels do not follow changes to inherited colour-scheme.
    const scheme = node.ownerDocument.defaultView?.matchMedia('(prefers-color-scheme: dark)')
    const recolor = () => {
      if (series.some((s, i) => resolve(node, s.color) !== inks[i])) resize()
    }
    scheme?.addEventListener('change', recolor)
    const themes = new MutationObserver(recolor)
    for (let el = node.parentElement; el; el = el.parentElement) themes.observe(el, {attributes:true})
    return () => {
      themes.disconnect()
      scheme?.removeEventListener('change', recolor)
      observer.disconnect()
      refresh.current = () => {}
    }
  }, [series, count])

  function inspect(event: MouseEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.width) return
    const fraction = ((event.clientX - rect.left) * 640 / rect.width - 8) / 624
    select(Math.min(count - 1, Math.max(0, Math.floor(fraction * count))))
  }

  return <canvas ref={canvas} aria-hidden="true" width={640} height={300}
    style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '640 / 300' }}
    onPointerMove={inspect} onPointerEnter={inspect} onClick={inspect} />
}
