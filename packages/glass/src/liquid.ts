const svgNS = 'http://www.w3.org/2000/svg';
let serial = 0;

/**
 * Shape a displacement field for the control's bevel. The two channels
 * encode sample offsets only. Page content stays in the browser compositor.
 */
function bevel(doc: Document, w: number, h: number, radius: number) {
  const map = doc.createElement('canvas');
  map.width = w;
  map.height = h;
  const ctx = map.getContext('2d');
  if (!ctx) return;
  const pixels = ctx.createImageData(w, h);
  const edge = Math.min(16, h * .32, w * .32);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x + .5 - w / 2, dy = y + .5 - h / 2;
      const u = Math.abs(dx) - w / 2 + radius;
      const v = Math.abs(dy) - h / 2 + radius;
      const length = Math.hypot(Math.max(u,0), Math.max(v,0));
      const depth = radius - length - Math.min(Math.max(u,v), 0);
      const slope = Math.pow(1 - Math.min(1, Math.max(0, depth / edge)), 2);
      const nx = length ? Math.max(u,0) / length : Number(u > v);
      const ny = length ? Math.max(v,0) / length : Number(u <= v);
      const i = (y * w + x) * 4;
      pixels.data[i] = 128 - Math.sign(dx) * nx * slope * 127;
      pixels.data[i+1] = 128 - Math.sign(dy) * ny * slope * 127;
      pixels.data[i+3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return map.toDataURL();
}

/** Enhance one native control. Its semantics, events and children stay untouched. */
export function mountLiquidGlass(element: HTMLElement) {
  const doc = element.ownerDocument;
  const win = doc.defaultView;
  const hadClass = element.classList.contains('fj-liquid');
  element.classList.add('fj-liquid');
  const cleanup: Array<() => void> = [];
  const destroy = () => {
    cleanup.splice(0).reverse().forEach(fn => fn());
    if (!hadClass) element.classList.remove('fj-liquid');
  };
  if (!win?.ResizeObserver || !win.CSS?.supports('backdrop-filter', 'url("#lens")')) return { destroy };
  const svg = doc.createElementNS(svgNS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
  const filter = doc.createElementNS(svgNS, 'filter');
  do { filter.id = 'fj-liquid-' + ++serial; } while (doc.getElementById(filter.id));
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  for (const axis of ['x','y']) filter.setAttribute(axis, '0%');
  for (const axis of ['width','height']) filter.setAttribute(axis, '100%');
  const field = doc.createElementNS(svgNS, 'feImage');
  field.setAttribute('preserveAspectRatio', 'none');
  field.setAttribute('result', 'field');
  const lens = doc.createElementNS(svgNS, 'feDisplacementMap');
  lens.setAttribute('in', 'SourceGraphic');
  lens.setAttribute('in2', 'field');
  lens.setAttribute('xChannelSelector', 'R');
  lens.setAttribute('yChannelSelector', 'G');
  filter.append(field, lens);
  svg.append(filter);
  doc.body.append(svg);
  const quiet = win.matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce), (forced-colors: active), (prefers-contrast: more)');
  function resize() {
    element.style.removeProperty('--fj-lens');
    const w = element.offsetWidth, h = element.offsetHeight;
    if (quiet.matches || !w || !h || w * h > 300000) return;
    const corner = win!.getComputedStyle(element).borderTopLeftRadius;
    const radius = Math.min(w / 2, h / 2, corner.endsWith('%') ? Math.min(w,h) * parseFloat(corner) / 100 : parseFloat(corner) || 0);
    const url = bevel(doc, w, h, radius);
    if (!url) return;
    field.setAttribute('href', url);
    lens.setAttribute('scale', String(Math.min(36, h * .7, w * .7)));
    element.style.setProperty('--fj-lens', 'url("#' + filter.id + '")');
  }
  function point(event: PointerEvent) {
    if (quiet.matches) return;
    const rect = element.getBoundingClientRect();
    element.style.setProperty('--fj-gleam', ((event.clientX - rect.left) / rect.width * 100) + '%');
  }
  const reset = () => element.style.removeProperty('--fj-gleam');
  const observer = new win.ResizeObserver(resize);
  observer.observe(element);
  element.addEventListener('pointermove', point);
  element.addEventListener('pointerleave', reset);
  quiet.addEventListener('change', resize);
  cleanup.push(() => {
    observer.disconnect();
    quiet.removeEventListener('change', resize);
    element.removeEventListener('pointermove', point);
    element.removeEventListener('pointerleave', reset);
    reset();
    element.style.removeProperty('--fj-lens');
    svg.remove();
  });
  return { destroy };
}
