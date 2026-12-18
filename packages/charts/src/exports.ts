import type { ChartConfig } from './types.js'

export type ChartFormat = 'csv' | 'svg' | 'png'

function csvCell(value: string | number) {
  if (typeof value === 'number') return String(value)
  // Escape spreadsheet formulas in user labels without converting negative data to text.
  const safe = /^[\s\u0000-\u001f]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(value) ? "'" + value : value
  return '"' + safe.replaceAll('"', '""') + '"'
}

export function chartCSV({labels, series}: ChartConfig): string {
  return [
    ['Label', ...series.map(s => s.name)],
    ...labels.map((label, i) => [label, ...series.map(s => s.values[i])]),
  ].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

const properties = [
  'color', 'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity',
  'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'stop-color',
  'stop-opacity', 'font-family', 'font-size', 'font-weight', 'text-anchor',
  'dominant-baseline', 'visibility', 'filter',
]

function snapshot(svg: SVGSVGElement, title: string) {
  const doc = svg.ownerDocument
  const view = doc.defaultView!
  // Jump entry animations and transitions to their end so the file shows the drawn chart.
  for (const motion of svg.getAnimations?.({subtree: true}) ?? []) motion.finish()
  const copy = svg.cloneNode(true) as SVGSVGElement
  const [, , width, height] = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number)
  if (!(width > 0 && height > 0)) throw new Error('A chart viewBox is required')
  const nodes = [svg, ...svg.querySelectorAll<SVGElement>('*')]
  const clones = [copy, ...copy.querySelectorAll<SVGElement>('*')]
  // Freeze the active theme in the detached image, without copying motion or layout rules.
  nodes.forEach((node, i) => {
    const style = view.getComputedStyle(node)
    const target = clones[i]
    target.removeAttribute('style')
    for (const key of properties) {
      const value = style.getPropertyValue(key)
      if (value) target.style.setProperty(key, value)
    }
  })
  // A series fading out after a legend change is already gone from the chart.
  copy.querySelectorAll('.fj-chart-ghost').forEach(node => node.remove())
  copy.setAttribute('width', String(width))
  copy.setAttribute('height', String(height))
  copy.removeAttribute('aria-labelledby')
  copy.setAttribute('aria-label', title)
  const xml = new view.XMLSerializer().serializeToString(copy)
  return {width, height, blob: new view.Blob([xml], {type: 'image/svg+xml;charset=utf-8'})}
}

async function rasterize(doc: Document, {width, height, blob}: ReturnType<typeof snapshot>) {
  const view = doc.defaultView!
  const url = view.URL.createObjectURL(blob)
  try {
    const image = new view.Image()
    image.src = url
    await image.decode()
    const canvas = doc.createElement('canvas')
    canvas.width = width * 2
    canvas.height = height * 2
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('PNG export requires canvas support')
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(data => data ? resolve(data) : reject(new Error('PNG encoding failed')), 'image/png')
    })
  } finally {
    view.URL.revokeObjectURL(url)
  }
}

export async function downloadChart(svg: SVGSVGElement, config: ChartConfig, format: ChartFormat): Promise<void> {
  const doc = svg.ownerDocument
  const view = doc.defaultView!
  let file: Blob
  if (format === 'csv') {
    file = new view.Blob(['\uFEFF', chartCSV(config)], {type: 'text/csv;charset=utf-8'})
  } else {
    const source = snapshot(svg, config.title)
    file = format === 'png' ? await rasterize(doc, source) : source.blob
  }
  const link = doc.createElement('a')
  const url = view.URL.createObjectURL(file)
  try {
    link.href = url
    link.download = (config.title.replace(/[^\p{L}\p{N}_]+/gu, '-').replace(/^-|-$/g, '').slice(0, 80) || 'chart') + '.' + format
    doc.body.append(link)
    link.click()
  } finally {
    link.remove()
    // Allow the browser to begin reading the file before releasing the URL.
    view.setTimeout(() => view.URL.revokeObjectURL(url), 1000)
  }
}
