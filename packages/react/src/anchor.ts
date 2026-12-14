import { morph } from '../../dom/morph.js'
// Pressure rotates and scales the button around its center, then translates it.
// Recover the resting layout without interrupting the spring or writing styles.
export function restingRect(button: HTMLElement) {
  const rect = button.getBoundingClientRect()
  if (!button.hasAttribute('data-fj-pulling')) return rect
  const [dx = 0, dy = 0] = button.style.getPropertyValue('--fj-pull').trim().split('px').map(Number)
  const width = button.offsetWidth, height = button.offsetHeight
  const left = rect.left + (rect.width - width) / 2 - dx
  const top = rect.top + (rect.height - height) / 2 - dy
  return {left, top, right:left + width, bottom:top + height}
}

/** Follow a native top-layer panel's trigger. Inline fallbacks use document flow. */
export function anchorPanel(button: HTMLElement, panel: HTMLElement, dismiss: () => void,
  align: 'start' | 'end' = 'start', offset?: {x:number; y:number} | null) {
  if (!panel.hasAttribute('popover')) {
    morph(panel,button,offset)
    return
  }
  const doc = button.ownerDocument
  const view = doc.defaultView!
  const root = doc.documentElement
  const gap = 8
  function place() {
    if (!button.getClientRects().length) return dismiss()
    const rect = restingRect(button)
    const rtl = view.getComputedStyle(button).direction === 'rtl'
    const width = panel.offsetWidth, height = panel.offsetHeight
    const maxX = root.clientWidth - width - gap, maxY = root.clientHeight - height - gap
    const below = root.clientHeight - rect.bottom
    const left = offset ? rect.left + offset.x :
      (align === 'end') !== rtl ? rect.right - width : rect.left
    const top = offset ? rect.top + offset.y :
      below >= height + 2 * gap || below >= rect.top ? rect.bottom + gap : rect.top - gap - height
    const x = Math.max(gap, Math.min(left, maxX)), y = Math.max(gap, Math.min(top, maxY))
    panel.style.left = x + 'px'
    panel.style.top = y + 'px'
    // Keep the attached corner still as the panel grows, including a clamped
    // context click or a menu flipped above its trigger.
    const end = (align === 'end') !== rtl
    const ox = offset ? left - x : end ? rect.right - x : rect.left - x
    const oy = offset ? top - y : y < rect.top ? height : 0
    panel.style.setProperty('--fj-origin', Math.max(0, Math.min(width,ox))+'px '+Math.max(0, Math.min(height,oy))+'px')
  }
  place()
  morph(panel,button,offset)
  view.addEventListener('scroll',place,true)
  view.addEventListener('resize',place)
  const resize = view.ResizeObserver && new view.ResizeObserver(place)
  resize?.observe(button)
  resize?.observe(panel)
  // ResizeObserver misses transforms. Measure once more at rest, including
  // when a transformed ancestor changes the scale of the pressure offset.
  const settle = new view.MutationObserver(place)
  settle.observe(button,{attributeFilter:['data-fj-pulling']})
  function transition(event: TransitionEvent) {
    if (event.target === button && event.propertyName === 'transform') place()
  }
  button.addEventListener('transitionend',transition)
  return () => {
    button.removeEventListener('transitionend',transition)
    view.removeEventListener('scroll',place,true)
    view.removeEventListener('resize',place)
    resize?.disconnect()
    settle.disconnect()
  }
}
