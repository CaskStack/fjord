import { useEffect, useRef, type ComponentPropsWithoutRef, type CSSProperties } from 'react'
import { mountAmbient, type AmbientHandle } from '../../orbs/dist/ambient.js'

/** The ambient shaders. Kept here so the published declarations need no sibling package. */
export type AmbientShader = 'mesh' | 'grain' | 'fluted'

export type AmbientBackgroundProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** mesh, grain or fluted. */
  shader?: AmbientShader
  /** Three to five CSS colours. The first is the deepest. */
  colors?: string[]
  /** Drift rate. 1 is the default and 0 holds a still frame. */
  speed?: number
  /** Upper bound for the canvas pixel ratio. Defaults to 1.5. */
  maxPixelRatio?: number
}

const fallback = ['#0a1339', '#304694', '#2ce0ce', '#8456ff', '#caeffa']

/** A decorative shader that fills its positioned parent behind the content.
 * It is hidden from assistive technology and ignores the pointer. */
export function AmbientBackground({ shader = 'mesh', colors, speed = 1, maxPixelRatio = 1.5, className, style, ...props }: AmbientBackgroundProps) {
  const element = useRef<HTMLDivElement>(null)
  const handle = useRef<AmbientHandle | null>(null)
  const palette = (colors?.length ? colors : fallback).slice(0, 5)
  const key = palette.join('|')
  const vars: Record<string, string> = {}
  // Same rule as the renderer: pad to three with the last colour, then wrap.
  const base = palette.length < 3 ? [...palette, ...Array(3 - palette.length).fill(palette[palette.length - 1])] : palette
  for (let i = 0; i < 5; i++) vars['--fj-ambient-' + (i + 1)] = base[i % base.length]
  useEffect(() => {
    const current = mountAmbient(element.current!, { shader, colors: palette, speed, maxPixelRatio })
    handle.current = current
    return () => {
      current.destroy()
      handle.current = null
    }
  }, [])
  useEffect(() => {
    handle.current?.update({ shader, colors: palette, speed, maxPixelRatio })
  }, [shader, key, speed, maxPixelRatio])
  return <div {...props} ref={element} className={className ? 'fj-ambient ' + className : 'fj-ambient'}
    style={{ ...vars, ...style } as CSSProperties} data-shader={shader} aria-hidden="true" />
}
