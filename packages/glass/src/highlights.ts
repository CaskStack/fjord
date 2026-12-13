import { pressure } from './pressure.js';
/** A single pointer listener serves the whole scope, including future controls. */
export function observeHighlights(root: HTMLElement | Document = document) {
  const win = (root.ownerDocument ?? root as Document).defaultView;
  if (!win?.matchMedia) return { destroy() {} };
  const quiet = win.matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce), (forced-colors: active), (prefers-contrast: more)');
  const release = pressure(root, 'button.fj-button');
  let active: HTMLElement | null = null;
  function clear() {
    active?.style.removeProperty('--fj-pointer-x');
    active?.style.removeProperty('--fj-pointer-y');
    active = null;
  }
  function move(event: Event) {
    const e = event as PointerEvent;
    if (quiet.matches || e.pointerType === 'touch' || !(e.target instanceof win!.Element)) return clear();
    const el = e.target.closest<HTMLElement>('.fj-button,.fj-input');
    const material = el?.closest('[data-fjord-material]')?.getAttribute('data-fjord-material');
    if (!el || !root.contains(el) || !material || material === 'solid' || el.matches(':disabled') ||
        el.closest('[data-fjord-motion]')?.getAttribute('data-fjord-motion') === 'none' ||
        el.closest('[data-fjord-preset]')?.getAttribute('data-fjord-preset') === 'contrast') return clear();
    if (el !== active) clear();
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    active = el;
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
    release();
    root.removeEventListener('pointermove',move);
    root.removeEventListener('pointerout',leave);
    root.removeEventListener('pointercancel',clear);
    quiet.removeEventListener('change',clear);
  }};
}
