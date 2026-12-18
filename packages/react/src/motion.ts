// Internal motion helpers. Both fall back to an instant, synchronous update
// whenever motion is off, so callers and tests see the same order of events.
import { useLayoutEffect, useRef, useState } from 'react'

const quiet = '[data-fjord-motion=none],[data-fjord-motion=reduced]'

/** True when the user and every ancestor allow motion for this element. */
export function motionAllowed(node: Element | null | undefined): node is Element {
  if (!node?.isConnected) return false
  const view = node.ownerDocument.defaultView
  if (!view?.matchMedia || view.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  return !node.closest(quiet)
}

/**
 * Mark elements as leaving, wait for the exit transition the stylesheet gives
 * them, then call done once. Without a running exit transition done runs at once.
 * Returns a function that cancels the pending call.
 */
export function leave(nodes: readonly Element[], done: () => void): () => void {
  let live = true
  const finish = () => { if (live) { live = false; done() } }
  const moving = nodes.filter(motionAllowed)
  for (const node of moving) node.setAttribute('data-fj-leaving', '')
  // Reading the animations flushes style, so the exit transition starts now.
  const runs = moving.flatMap(node => node.getAnimations?.() ?? [])
    .filter(run => (run as CSSTransition).transitionProperty === 'opacity')
  if (!runs.length) {
    for (const node of moving) node.removeAttribute('data-fj-leaving')
    finish()
  } else {
    Promise.allSettled(runs.map(run => run.finished)).then(() => {
      finish()
      // If the owner kept the element after all, bring it back rather than leave it invisible.
      setTimeout(() => {
        for (const node of moving) if (node.isConnected) node.removeAttribute('data-fj-leaving')
      }, 50)
    })
  }
  return () => { live = false }
}

let boards = 0
let running = 0

function reordering(html: HTMLElement, on: boolean) {
  running += on ? 1 : -1
  html.toggleAttribute('data-fj-reordering', running > 0)
}

/**
 * Animate a reorder with the View Transitions API. Items inside the returned
 * ref carry data-fj-reorder="<stable id>". Render hold(list) instead of the
 * list and call run(apply), where apply sets the new state and calls onChange.
 * apply always runs at once, so consumers hear about the change in the same
 * task. While the transition captures the old state, hold keeps returning the
 * list as it was, then lets the new one through. Without the API, or with
 * motion off, nothing is held.
 */
export function useReorder<T extends HTMLElement>() {
  const root = useRef<T>(null)
  const prefix = useRef('')
  if (!prefix.current) prefix.current = 'fj-reorder-' + (++boards).toString(36)
  const names = useRef(new Map<string, string>())
  const commit = useRef<(() => void) | null>(null)
  const active = useRef(false)
  const held = useRef<{value: unknown} | null>(null)
  const shown = useRef<unknown>(undefined)
  const [, redraw] = useState(0)

  // Every commit releases a waiting transition, so the new snapshot shows it.
  useLayoutEffect(() => { commit.current?.() })
  useLayoutEffect(() => () => { commit.current?.() }, [])

  function label(on: boolean) {
    for (const item of root.current?.querySelectorAll<HTMLElement>('[data-fj-reorder]') ?? []) {
      const key = item.dataset.fjReorder!
      let name = names.current.get(key)
      if (!name) names.current.set(key, name = prefix.current + '-' + names.current.size)
      for (const [property, value] of [['view-transition-name', name], ['view-transition-class', 'fj-reorder']]) {
        if (on) item.style.setProperty(property, value)
        else item.style.removeProperty(property)
      }
    }
  }

  function hold<V>(value: V): V {
    if (held.current) return held.current.value as V
    shown.current = value
    return value
  }

  function run(apply: () => void) {
    const node = root.current
    const doc = node?.ownerDocument
    if (active.current || !doc?.startViewTransition || !motionAllowed(node)) return apply()
    active.current = true
    label(true)
    const html = doc.documentElement
    reordering(html, true)
    held.current = {value: shown.current}
    let transition: ViewTransition
    try {
      transition = doc.startViewTransition(() => new Promise<void>(resolve => {
        const timer = setTimeout(release, 200)
        function release() {
          clearTimeout(timer)
          commit.current = null
          label(true)
          resolve()
        }
        commit.current = release
        held.current = null
        redraw(count => count + 1)
      }))
    } catch {
      held.current = null
      active.current = false
      reordering(html, false)
      label(false)
      return apply()
    }
    transition.ready.catch(() => {})
    transition.finished.catch(() => {}).finally(() => {
      held.current = null
      active.current = false
      reordering(html, false)
      label(false)
    })
    apply()
  }

  /** True while the old order is still on screen, before the new one renders. */
  const holding = () => held.current !== null

  return {root, run, hold, holding}
}
