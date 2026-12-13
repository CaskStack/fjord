import { MODE_DRAWS, resolvePreset, type OrbState } from 'thinking-orbs/engine';

const aliases: Record<string, OrbState> = {
  thinking: 'working', idle: 'breathing', speaking: 'listening',
};

/** Shared by the imperative and React bindings. Keep status text outside the canvas. */
export function mountDots(root: HTMLElement) {
  const doc = root.ownerDocument;
  const win = doc.defaultView;
  if (!win?.CanvasRenderingContext2D) return;
  const canvas = doc.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'fj-dots';
  root.append(canvas);
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  const scheme = win.matchMedia('(prefers-color-scheme: dark)');
  let visible = true;
  let raf = 0;
  let previous = 0;
  let time = 0;
  let preset = resolvePreset('working', 64);
  let size: 20 | 32 | 64 = 64;
  let dark = false;
  let voice = false;

  function draw(now: number) {
    if (previous && now - previous < 32) { raf = win!.requestAnimationFrame(draw); return; }
    if (previous) time += Math.max(0, Math.min(100, now - previous)) / 1000;
    previous = now;
    const { mode, speed, opts } = preset;
    const level = Number(root.style.getPropertyValue('--fj-amplitude')) || 0;
    const scale = voice && !reduced.matches ? .84 + .16 * level : 1;
    ctx!.clearRect(0, 0, size, size);
    ctx!.save();
    ctx!.translate(size * (1 - scale) / 2, size * (1 - scale) / 2);
    ctx!.scale(scale, scale);
    MODE_DRAWS[mode](ctx!, size, time * speed, dark, opts);
    ctx!.restore();
    if (!reduced.matches) raf = win!.requestAnimationFrame(draw);
  }

  function refresh() {
    win!.cancelAnimationFrame(raf);
    previous = 0;
    if (!visible || doc.hidden) return;
    const state = root.dataset.state || 'idle';
    voice = state === 'listening' || state === 'speaking';
    const diameter = parseFloat(root.style.getPropertyValue('--fj-orb-size')) || 64;
    size = diameter < 26 ? 20 : diameter < 48 ? 32 : 64;
    preset = resolvePreset(aliases[state] ?? state as OrbState, size);
    const theme = root.closest('[data-fjord-mode]')?.getAttribute('data-fjord-mode');
    dark = theme ? theme === 'dark' : scheme.matches;
    const pixels = Math.max(1, Math.min(2048, Math.round(diameter * win!.devicePixelRatio)));
    if (canvas.width !== pixels || canvas.height !== pixels) canvas.width = canvas.height = pixels;
    ctx!.setTransform(pixels / size, 0, 0, pixels / size, 0, 0);
    draw(win!.performance.now());
  }

  const intersection = win.IntersectionObserver && new win.IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  });
  intersection?.observe(root);
  const themes = new win.MutationObserver(refresh);
  for (let node: HTMLElement | null = root; node; node = node.parentElement) {
    themes.observe(node, { attributes: true, attributeFilter: ['data-fjord-mode'] });
  }
  reduced.addEventListener('change', refresh);
  scheme.addEventListener('change', refresh);
  doc.addEventListener('visibilitychange', refresh);
  refresh();
  return {
    refresh,
    destroy() {
      intersection?.disconnect();
      themes.disconnect();
      reduced.removeEventListener('change', refresh);
      scheme.removeEventListener('change', refresh);
      doc.removeEventListener('visibilitychange', refresh);
      win!.cancelAnimationFrame(raf);
      canvas.remove();
    },
  };
}
