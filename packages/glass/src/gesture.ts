// Preserve the browser's range value, focus, keyboard and form behavior.
// Only the switch needs a custom drag position. A tap still uses native click.
export function gesture(input: HTMLInputElement, quiet: MediaQueryList, delegatedHost?: HTMLElement) {
  const host = delegatedHost ?? input
  const toggle = input.type === 'checkbox'
  const win = input.ownerDocument.defaultView!
  const style = input.style
  let id = -1, start = 0, previous = 0, time = 0, travel = 0, dragged = false
  let released = 0, liquid = false
  let frame = 0, last = 0, lift = 0, velocity = 0, speed = 0, moving = true
  const clear = () => {
    win.cancelAnimationFrame(frame)
    frame = last = lift = velocity = speed = 0
    style.removeProperty('--fj-lift')
    style.removeProperty('--fj-stretch')
  }
  // A damped spring for lift, with a faster relaxation for lateral strain.
  function step() {
    const now = win.performance.now()
    const target = id < 0 ? 0 : 1
    const dt = Math.min(.25, (now - last) / 1000)
    const steps = Math.max(4, Math.ceil(dt * 125))
    last = now
    for (let t = 0; t < steps; t++) {
      velocity += (900 * (target - lift) - (liquid ? 20 : 34) * velocity) * dt / steps
      lift += velocity * dt / steps
    }
    speed *= Math.exp((liquid ? -9 : -15) * dt)
    const settled = Math.abs(target - lift) + Math.abs(velocity)/30 + speed < .006
    frame = settled ? 0 : win.requestAnimationFrame(step)
    if (settled && !target) return clear()
    style.setProperty('--fj-lift', String(settled ? 1 : Math.max(0,lift)))
    style.setProperty('--fj-stretch', String(settled ? 0 : speed))
  }
  function wake() {
    if (!moving || frame) return
    last = win.performance.now()
    frame = win.requestAnimationFrame(step)
  }
  // Interval thumbs have their own shared rail. A single slider keeps its
  // committed stop even after the pointer-only override has been removed.
  const rail = !toggle && !delegatedHost
  function fill() {
    if (!rail) return
    const min = Number(input.min) || 0, max = Number(input.max || 100)
    const part = max > min ? (input.valueAsNumber - min) / (max - min) : 0
    const stop = 'calc(' + part*100 + '% + ' + (16-32*part) + 'px)'
    style.setProperty('--fj-committed',stop)
    if (id >= 0) style.setProperty('--fj-fill',stop)
  }
  // Read after the native reset or controlled event handler restores value.
  let pending = 0
  function sync() {
    win.cancelAnimationFrame(pending)
    pending = win.requestAnimationFrame(fill)
  }
  const changes = rail && new win.MutationObserver(fill)
  const form = rail && input.form
  if (changes) {
    changes.observe(input,{attributeFilter:['value','min','max','step']})
    input.addEventListener('input',sync)
    input.addEventListener('change',sync)
    if (form) form.addEventListener('reset',sync)
    fill()
  }
  function down(e: PointerEvent) {
    if (input.disabled || id !== -1 || !e.isPrimary || (e.type === 'pointerdown' && e.button !== 0)) return
    id = e.pointerId
    win.addEventListener('pointerup', finish, true)
    win.addEventListener('pointercancel', finish, true)
    fill()
    if (quiet.matches) moving = false
    if (liquid && moving) velocity = 12
    if (moving) style.setProperty('--fj-lift',String(lift))
    previous = start = e.clientX
    time = e.timeStamp
    dragged = false
    if (toggle) {
      travel = Number(input.checked)
      if (input.hasPointerCapture(id) === false && e.isTrusted) input.setPointerCapture(id)
    }
    wake()
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== id) return
    const delta = e.clientX - start
    speed = Math.min(1, Math.abs(e.clientX - previous) / Math.max(8,e.timeStamp - time))
    previous = e.clientX
    time = e.timeStamp
    if (toggle && (dragged || Math.abs(delta) > 3)) {
      dragged = true
      const span = Math.max(1, input.offsetWidth - input.offsetHeight)
      travel = Math.max(0,Math.min(1,Number(input.checked) + delta / span * (input.matches(':dir(rtl)') ? -1 : 1)))
      style.setProperty('--fj-drag', String(travel))
      style.setProperty('--fj-duration','0s')
    }
    wake()
  }
  function finish(e: PointerEvent) {
    if (e.pointerId !== id) return
    id = -1
    win.removeEventListener('pointerup', finish, true)
    win.removeEventListener('pointercancel', finish, true)
    style.removeProperty('--fj-duration')
    style.removeProperty('--fj-drag')
    style.removeProperty('--fj-fill')
    // Touch browsers often suppress click after a swipe. Commit the native
    // checkbox here and consume only the compatibility click for this drag.
    if (e.type !== 'pointerup') {
      dragged = false
      if (liquid) return clear()
    }
    if (liquid && moving) {
      // Give short taps a lift and let a held lens spring back into its rail.
      velocity = lift < .35 ? 24 : -12
      speed = Math.max(speed,.55)
    }
    released = e.timeStamp
    if (dragged && input.checked !== (travel >= .5)) input.click()
    wake()
  }
  function click(e: MouseEvent) {
    if (toggle && dragged && e.detail && e.timeStamp - released < 500) {
      dragged = false
      e.preventDefault()
      e.stopImmediatePropagation()
    }
  }
  if (!delegatedHost) input.addEventListener('pointerdown', down)
  host.addEventListener('pointermove', move)
  input.addEventListener('click', click, true)
  host.addEventListener('lostpointercapture',finish)
  return {
    down,
    motion(enabled: boolean) {
      const fluid = input.closest('[data-fjord-motion]')?.getAttribute('data-fjord-motion') === 'liquid'
      if (!enabled || liquid !== fluid) clear()
      moving = enabled
      liquid = fluid
    },
    destroy() {
      if (changes) {
        changes.disconnect()
        win.cancelAnimationFrame(pending)
        input.removeEventListener('input',sync)
        input.removeEventListener('change',sync)
        if (form) form.removeEventListener('reset',sync)
        style.removeProperty('--fj-committed')
      }
      style.removeProperty('--fj-fill')
      input.removeEventListener('pointerdown', down)
      host.removeEventListener('pointermove', move)
      input.removeEventListener('click', click, true)
      win.removeEventListener('pointerup', finish, true)
      win.removeEventListener('pointercancel', finish, true)
      host.removeEventListener('lostpointercapture',finish)
      style.removeProperty('--fj-duration')
      style.removeProperty('--fj-drag')
      clear()
    },
  }
}
