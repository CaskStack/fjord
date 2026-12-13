import { selections } from './liquid.js';
import { watchOptics } from './optics.js';
import { thumbs } from './thumbs.js';
import { pressure, presses, enabled } from './pressure.js';
/** Delegate to the scope, including controls inserted after mount. */
export function observeHighlights(root: HTMLElement | Document = document) {
  const win = (root.ownerDocument ?? root as Document).defaultView;
  if (!win?.matchMedia) return { destroy() {} };
  const quiet = win.matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce), (forced-colors: active), (prefers-contrast: more)');
  const stopSelection = selections(root, quiet);
  const stopThumbs = thumbs(root, quiet);
  const release = pressure(root, presses);
  const targets = presses + ',.fj-input';
  let unwatch: (()=>void) | undefined;
  let active: HTMLElement | null = null;
  function clear() {
    unwatch?.();
    unwatch = undefined;
    active?.removeAttribute('data-fj-gleam');
    active?.style.removeProperty('--fj-pointer-x');
    active?.style.removeProperty('--fj-pointer-y');
    active = null;
  }
  function move(event: Event) {
    const e = event as PointerEvent;
    if (quiet.matches || e.pointerType === 'touch' || !(e.target instanceof win!.Element)) return clear();
    const el = e.target.closest<HTMLElement>(targets);
    if (!el || !root.contains(el) || !enabled(el)) return clear();
    if (el !== active) clear();
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (!active) {
      active = el;
      el.setAttribute('data-fj-gleam','');
      unwatch = watchOptics(el, () => {
        if (!root.contains(el) || !enabled(el)) clear();
      });
    }
    el.style.setProperty('--fj-pointer-x', ((e.clientX - rect.left)/rect.width*100).toFixed(1)+'%');
    el.style.setProperty('--fj-pointer-y', ((e.clientY - rect.top)/rect.height*100).toFixed(1)+'%');
  }
  function leave(event: Event) {
    const next = (event as PointerEvent).relatedTarget;
    if (!(next instanceof win!.Node) || !active?.contains(next)) clear();
  }
  root.addEventListener('pointermove',move,{passive:true});
  root.addEventListener('pointerout',leave);
  root.addEventListener('pointercancel',clear);
  quiet.addEventListener('change',clear);
  return { destroy() {
    clear();
    stopSelection?.();
    stopThumbs();
    release();
    root.removeEventListener('pointermove',move);
    root.removeEventListener('pointerout',leave);
    root.removeEventListener('pointercancel',clear);
    quiet.removeEventListener('change',clear);
  }};
}
