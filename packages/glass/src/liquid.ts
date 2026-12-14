import { pressure, presses } from './pressure.js';
import { gesture } from './gesture.js';
import { corners, edgeWidth, optics, watchOptics } from './optics.js';
const svgNS = 'http://www.w3.org/2000/svg';
let serial = 0;

// Share only the encoded geometry, never live SVG nodes or page pixels.
// Bound each document to 16 small shapes and let closed documents go.
const bevels = new WeakMap<Document, Map<string,string>>();

/**
 * Shape a displacement field for the control's bevel. The two channels
 * encode sample offsets only. Page content stays in the browser compositor.
 */
function bevel(doc: Document, w: number, h: number, radii: number[], index: number, edge: number) {
  const map = doc.createElement('canvas');
  map.width = w;
  map.height = h;
  const ctx = map.getContext('2d');
  if (!ctx) return;
  const pixels = ctx.createImageData(w, h);

  // Circular shoulder. q = sin(incidence), z = cos(incidence).
  // Trace through the curved face into glass, then intersect the flat back.
  // Tabulate the profile once, independent of the length of the perimeter.
  const profile = new Float32Array(257);
  for (let i = 0; i <= 256; i++) {
    const q = i / 256, z = Math.sqrt(1 - q*q);
    const angle = Math.asin(q) - Math.asin(q / index);
    profile[i] = Math.tan(angle) * (.43 + .57*z);
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x + .5 - w / 2, dy = y + .5 - h / 2;
      const radius = radii[(dy>0 ? 2 : 0)+(dx>0 ? 1 : 0)];
      const u = Math.abs(dx) - w / 2 + radius;
      const v = Math.abs(dy) - h / 2 + radius;
      const length = Math.hypot(Math.max(u,0), Math.max(v,0));
      const depth = radius - length - Math.min(Math.max(u,v), 0);
      const t = Math.min(1, Math.max(0, depth / edge));
      // Ease to a flat center with zero change of slope at the join.
      const slope = profile[Math.round((1-t*t)**2*256)];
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

// React and standalone JS ship separately. Share ownership even when an
// application loads both bundles or observes overlapping Livewire regions.
const owner = Symbol.for('@caskstack/fjord-glass/liquid/v1');
type Control = HTMLElement & {
  [owner]?: { leases: number; addedClass: boolean; dispose: () => void };
};

type Handle = { destroy: () => void };

/** Enhance one native control. Release each handle once its caller is done. */
export function mountLiquidGlass(element: HTMLElement): Handle {
  const control: Control = element;
  if (!control[owner]) {
    const addedClass = !element.classList.contains('fj-liquid');
    if (addedClass) element.classList.add('fj-liquid');
    control[owner] = { leases: 0, addedClass, dispose: attach(element) };
  }
  const instance = control[owner];
  instance.leases++;
  let released = false;
  return {
    destroy() {
      if (released) return;
      released = true;
      if (--instance.leases) return;
      delete control[owner];
      instance.dispose();
      if (instance.addedClass) element.classList.remove('fj-liquid');
    },
  };
}

/**
 * Enhance .fj-liquid controls in a stable root across template updates.
 * Reconcile the final DOM after each batch so a move keeps the same lens.
 */
export function observeLiquidGlass(root: HTMLElement | Document = document): Handle {
  const doc = root.ownerDocument ?? (root as Document);
  const win = doc.defaultView;
  if (!win) return { destroy() {} };
  const handles = new Map<Control, Handle>();

  function reconcile(node: Node) {
    if (!(node instanceof win!.HTMLElement)) return;
    const control: Control = node;
    const current = handles.get(control);
    // An imperative mount may have added the class itself. Don't retain it
    // after that caller has released its handle.
    if (root.contains(control) && control.classList.contains('fj-liquid') && !control[owner]?.addedClass) {
      if (!current) handles.set(control, mountLiquidGlass(control));
    } else if (current) {
      current.destroy();
      handles.delete(control);
    }
  }

  function scan(node: Node) {
    if (!(node instanceof win!.HTMLElement || node instanceof win!.Document)) return;
    reconcile(node);
    node.querySelectorAll('.fj-liquid').forEach(reconcile);
  }

  scan(root);
  const observer = new win.MutationObserver(records => {
    let removed = false;
    for (const record of records) {
      if (record.type === 'attributes') reconcile(record.target);
      else {
        record.addedNodes.forEach(scan);
        removed ||= Array.from(record.removedNodes).some(node => node instanceof win.HTMLElement);
      }
    }
    // A detached subtree can be emptied or lose classes before delivery.
    if (removed) for (const control of handles.keys()) {
      if (!root.contains(control)) reconcile(control);
    }
  });
  observer.observe(root, { childList: true, subtree: true, attributeFilter: ['class'] });
  return {
    destroy() {
      observer.disconnect();
      for (const handle of handles.values()) handle.destroy();
      handles.clear();
    },
  };
}

function displacement(doc: Document) {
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
  return {svg,filter,field,lens};
}

const rails = '.fj-tabs>[role=tablist],.fj-liquid-group,.fj-cal-actions.fj-pane,.fj-glass-dock';

// One temporary field for the traveling pseudo-element, never for its labels.
// Follow the browser's transition clock, including interrupted or reversed trips.
export function selections(root: HTMLElement | Document, quiet: MediaQueryList) {
  const doc = root.ownerDocument ?? root as Document;
  const win = doc.defaultView!;
  if (!win.CSS?.supports('backdrop-filter','url("#lens")')) return;
  const active = new Map<HTMLElement,{trip:Animation; strength:number; start:number; release:()=>void}>();
  const token = '--fj-selection-lens';
  const geometry = /^(left|right|top|width|height)$/;
  const running = (host: HTMLElement) => host.getAnimations({subtree:true}).find(a => {
    const effect = a.effect as KeyframeEffect;
    return a.playState === 'running' && effect?.target === host && effect.pseudoElement === '::after' &&
      geometry.test((a as CSSTransition).transitionProperty);
  });
  function travel(event: Event) {
    const e = event as TransitionEvent;
    const host = e.target;
    if (quiet.matches || e.pseudoElement !== '::after' || !(host instanceof win.HTMLElement) ||
        !host.getAnimations || !host.matches(rails) || !geometry.test(e.propertyName)) return;
    const trip = running(host);
    if (!trip) return;
    const current = active.get(host);
    if (current) {
      // A reversal starts at the strength already visible, not zero.
      if (current.trip !== trip) current.start = current.strength;
      current.trip = trip;
      return;
    }
    // Another observer or a separately bundled React mount owns this rail.
    if (host.style.getPropertyValue(token)) return;
    const target = host.querySelector<HTMLElement>(':scope > :is(button[aria-selected=true],button[aria-pressed=true],label:has(>input:checked),a[aria-current]:not([aria-current=false]))');
    if (!target) return;
    const w = target.offsetWidth, h = target.offsetHeight;
    const m = optics(host);
    if (!w || !h || w*h>65536 || m.solid || !m.motion || !m.refraction) return;
    const radii = corners(win.getComputedStyle(host,'::after'),Math.min(w,h));
    const edge = edgeWidth(Math.min(w,h),m.bevel);
    let url;
    try { url = bevel(doc,w,h,radii,m.index,edge); } catch { return; }
    if (!url || url === 'data:,') return;
    const {svg,field,lens,filter} = displacement(doc);
    field.setAttribute('href',url);
    doc.body.append(svg);
    host.style.setProperty(token,'url("#'+filter.id+'")');
    let frame = 0;
    const stop = watchOptics(host,() => {
      const state = optics(host);
      if (state.solid || !state.motion || !state.refraction) release();
    });
    const release = () => {
      stop();
      win.cancelAnimationFrame(frame);
      host.style.removeProperty(token);
      active.delete(host);
      svg.remove();
    };
    const flight = {trip,release,strength:0,start:0};
    active.set(host,flight);
    const amplitude = m.depth*m.refraction*Math.min(w,h,48,3.125*edge);
    const tick = () => {
      if (!root.contains(host) || !host.isConnected || quiet.matches) return release();
      // A synchronous layout read can cancel the current transition a frame
      // before its replacement dispatches transitionrun. Preserve the field.
      if (flight.trip.playState !== 'running') {
        const next = running(host);
        if (!next) return release();
        flight.start = flight.strength;
        flight.trip = next;
      }
      const animation = flight.trip;
      const t = Number(animation.currentTime)/Number(animation.effect?.getComputedTiming().endTime);
      if (!(t<1)) return release();
      flight.strength = Math.max(flight.start*(1-t),Math.sin(Math.PI*t));
      lens.setAttribute('scale',String(flight.strength*amplitude));
      frame = win.requestAnimationFrame(tick);
    }
    tick();
  }
  root.addEventListener('transitionrun',travel);
  return () => {
    root.removeEventListener('transitionrun',travel);
    active.forEach(flight=>flight.release());
  };
}

function attach(element: HTMLElement) {
  const doc = element.ownerDocument;
  const win = doc.defaultView;
  if (!doc.body || !win?.ResizeObserver || !win.matchMedia) return () => {};
  const quiet = win.matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce), (forced-colors: active), (prefers-contrast: more)');
  const thumb = element.matches('input:is([type=range],[role=switch])') ? gesture(element as HTMLInputElement, quiet) : null;
  const enhanced = win.CSS?.supports('backdrop-filter', 'url("#lens")');
  const interactive = element.matches('button,.fj-liquid-group,.fj-glass-dock,.fj-glass-toast,.fj-glass-radios .fj-liquid-badge,input:is([type=radio],[type=checkbox]):not([role=switch])');
  if (!enhanced && !thumb && !interactive) return () => {};
  const stopSelection = element.matches(rails) ? selections(element,quiet) : undefined;
  const {svg,filter,field,lens} = displacement(doc);
  // A moving thumb has its own coordinate system. A fixed resolution map
  // stretches with the pseudo-element, so drags need no map rebuilds.
  const orb = thumb && enhanced ? displacement(doc) : null;
  if (orb) svg.append(orb.filter);
  // Split only the backdrop, never the label. Reuse the bevel texture and
  // filter nodes while a designer edits depth or dispersion.
  const channels: SVGElement[] = [];
  let base = 0, separation = 0;
  const release = interactive ? pressure(element, presses, force=>tune(base*force,separation)) : undefined;
  function tune(scale: number, spread: number) {
    lens.setAttribute('scale', String(scale));
    if (!spread) {
      if (channels.length) filter.replaceChildren(field, lens);
      channels.length = 0;
      return;
    }
    if (!channels.length) {
      filter.replaceChildren(field);
      for (let i = 0; i < 3; i++) {
        const ray = i === 1 ? lens : lens.cloneNode() as SVGElement;
        channels.push(ray);
        const mask = doc.createElementNS(svgNS, 'feColorMatrix');
        const values = new Array(20).fill(0);
        values[i * 6] = values[18] = 1;
        mask.setAttribute('values', values.join(' '));
        filter.append(ray, mask);
        if (i) {
          const mix = doc.createElementNS(svgNS, 'feBlend');
          mix.setAttribute('mode', 'screen');
          mix.setAttribute('in2', 'sum' + (i - 1));
          mix.setAttribute('result', 'sum' + i);
          filter.append(mix);
        } else mask.setAttribute('result', 'sum0');
      }
    }
    channels[0].setAttribute('scale', String(scale + spread));
    channels[2].setAttribute('scale', String(scale - spread));
  }
  if (enhanced) doc.body.append(svg);
  let lastShape = '';
  let track = false;
  function clearLens() {
    element.style.removeProperty('--fj-lens');
    element.style.removeProperty('--fj-optical-blur');
    element.style.removeProperty('--fj-focused-blur');
    element.style.removeProperty('--fj-orb-lens');
    orb?.field.removeAttribute('href');
  }
  function resize() {
    const w = element.offsetWidth, h = element.offsetHeight;
    const material = optics(element);
    track = material.motion && !material.solid && !quiet.matches && material.highlight > 0;
    thumb?.motion(material.motion && !material.solid && !quiet.matches);
    if (!track) reset();
    if (!enhanced || material.solid || !material.refraction || quiet.matches || !w || !h || w * h > 300000) {
      lastShape = '';
      clearLens();
      reset();
      field.removeAttribute('href');
      base = separation = 0;
      tune(0, 0);
      return;
    }
    const radii = corners(win!.getComputedStyle(element),Math.min(w,h));
    const edge = edgeWidth(Math.min(w,h),material.bevel);
    const shape = [w,h,...radii,material.index,edge].join(':');
    const scale = material.depth * material.refraction * Math.min(76,3.75*edge);
    // Cap separation at two CSS pixels per side. Large panels use a
    // single pass, irrespective of the setting inherited from a parent.
    base = scale;
    separation = w * h > 65536 ? 0 : Math.max(0, material.dispersion) * Math.min(4, scale * .16);
    tune(base,separation);
    const finish = element.closest('[data-fjord-material]')?.getAttribute('data-fjord-material');
    if (finish === 'glass' || finish === 'crystal') element.style.setProperty('--fj-focused-blur',finish === 'glass' ? '.55px' : '.45px');
    else element.style.removeProperty('--fj-focused-blur');
    if (orb) orb.lens.setAttribute('scale', String(Math.min(26,h*.68)*material.refraction*material.depth));
    if (shape === lastShape) return;
    lastShape = shape;
    let cache = bevels.get(doc);
    if (!cache) bevels.set(doc, cache = new Map());
    let url = cache.get(shape);
    try {
      url ??= bevel(doc, w, h, radii, material.index, edge);
      if (orb) {
        const key = 'orb:'+material.index;
        const sphere = cache.get(key) ?? bevel(doc,64,64,[32,32,32,32],material.index,32);
        if (sphere && sphere !== 'data:,') {
          cache.set(key,sphere);
          if (cache.size > 16) cache.delete(cache.keys().next().value!);
          orb.field.setAttribute('href',sphere);
          element.style.setProperty('--fj-orb-lens','url("#'+orb.filter.id+'")');
        }
      }
    } catch {
      // Canvas reads may be unavailable under stricter browser settings.
    }
    if (!url || url === 'data:,') {
      clearLens();
      return;
    }
    if (w*h <= 65536) {
      cache.delete(shape);
      cache.set(shape,url);
      if (cache.size > 16) cache.delete(cache.keys().next().value!);
    }
    field.setAttribute('href', url);
    element.style.setProperty('--fj-optical-blur', '.45px');
    element.style.setProperty('--fj-lens', 'url("#' + filter.id + '")');
  }
  function point(event: PointerEvent) {
    if (!track) return;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    element.style.setProperty('--fj-gleam', (Math.max(0,Math.min(1,(event.clientX - rect.left) / rect.width)) * 100) + '%');
    element.style.setProperty('--fj-glint-y', (Math.max(0,Math.min(1,(event.clientY - rect.top) / rect.height)) * 100) + '%');
  }
  const reset = () => {
    element.style.removeProperty('--fj-gleam');
    element.style.removeProperty('--fj-glint-y');
  };
  const stop = watchOptics(element, resize);
  const observer = new win.ResizeObserver(resize);
  observer.observe(element);
  element.addEventListener('pointermove', point);
  element.addEventListener('pointerleave', reset);
  quiet.addEventListener('change', resize);
  return () => {
    observer.disconnect();
    stopSelection?.();
    release?.();
    thumb?.destroy();
    stop();
    quiet.removeEventListener('change', resize);
    element.removeEventListener('pointermove', point);
    element.removeEventListener('pointerleave', reset);
    reset();
    clearLens();
    svg.remove();
  };
}
