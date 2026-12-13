import { useLayoutEffect, useId, useState } from 'react'

// Keep inspection independent of a controlled chart's committed selection.
// Render outside the scrolling plot so the first and last points share a
// readable, keyboard-accessible callout even on a narrow dashboard.
export function useChartTip(count: number) {
  const id = useId()
  const [hover, setHover] = useState<number | null>(null)
  const [focus, setFocus] = useState<number | null>(null)
  const index = hover ?? focus
  const visible = index !== null && index < count
  useLayoutEffect(() => {
    if (!visible) return
    function dismiss(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setHover(null)
      setFocus(null)
    }
    document.addEventListener('keydown',dismiss,true)
    return () => document.removeEventListener('keydown',dismiss,true)
  },[visible])

  return {
    inspect: visible ? index : null,
    setHover,
    leave: () => setHover(null),
    point: (i:number) => ({
      'aria-describedby': index === i ? id : undefined,
      // Layout changes can fire pointerenter again after Escape. Only actual movement reopens a dismissed tip.
      onPointerMove: () => setHover(i),
      onFocus: () => { setHover(null); setFocus(i) },
      onBlur: () => { setFocus(null); setHover(null) },
    }),
    render: (text:(i:number) => string) => visible && (
      <span className="fj-chart-tip" role="tooltip" id={id}>{text(index)}</span>
    ),
  }
}
