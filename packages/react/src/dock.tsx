import type { MaterialProps } from './material.js';
import { useEffect, useRef, type ReactNode } from 'react';
import { mountLiquidGlass } from '../../glass/dist/liquid.js';
import { leave } from './motion.js';

export type GlassDockProps = MaterialProps & {
  label: string;
  items: readonly { label: string; href: string; icon?: ReactNode }[];
  current?: string;
  className?: string;
};

// React 19 calls the returned cleanup when it detaches the DOM ref.
function attach(node: HTMLElement | null) {
  if (node) return mountLiquidGlass(node).destroy;
}

export function GlassDock({material, label, items, current, className = ''}: GlassDockProps) {
  if (!items.length) return null;
  const active = items.findIndex(item => item.href === current);
  return <nav data-fjord-material={material} aria-label={label} ref={attach} className={('fj-liquid fj-glass-dock ' + className).trim()}>
    {items.map(({label, href, icon}, index) => (
      <a key={index} href={href} aria-current={active === index ? (href.startsWith('#') ? 'location' : 'page') : undefined}>
        {icon != null && <span aria-hidden="true">{icon}</span>}
        {label}
      </a>
    ))}
  </nav>;
}

export type GlassToastProps = MaterialProps & {
  message: string;
  onDismiss: () => void;
  tone?: 'info' | 'success' | 'error';
  /** Auto-dismiss after this many visible, unfocused milliseconds. Defaults to persistent. */
  duration?: number;
  className?: string;
};

export function GlassToast({material, message, onDismiss, tone = 'info', duration = 0, className = ''}: GlassToastProps) {
  const container = useRef<HTMLDivElement>(null);
  const latest = useRef(onDismiss);
  const dismissed = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const exit = useRef<(() => void) | undefined>(undefined);
  // The toast fades out before onDismiss removes it. With motion off it goes at once.
  function dismiss() {
    clearTimeout(timer.current);
    if (dismissed.current) return;
    dismissed.current = true;
    const node = container.current;
    exit.current = node ? leave([node], () => latest.current()) : (latest.current(), undefined);
  }
  useEffect(() => { latest.current = onDismiss; }, [onDismiss]);
  useEffect(() => () => exit.current?.(), []);
  useEffect(() => {
    if (container.current) return mountLiquidGlass(container.current).destroy;
  }, []);
  useEffect(() => {
    // New content brings back a toast that was on its way out.
    exit.current?.();
    exit.current = undefined;
    container.current?.removeAttribute('data-fj-leaving');
    dismissed.current = false;
    if (!container.current || !Number.isFinite(duration) || duration <= 0) return;
    const node = container.current;
    const doc = node.ownerDocument;
    let remaining = duration;
    let start = 0;
    let hovered = node.matches(':hover');
    let focused = node.contains(doc.activeElement);

    function update() {
      if (timer.current !== undefined) {
        clearTimeout(timer.current);
        timer.current = undefined;
        remaining -= Date.now() - start;
      }
      if (hovered || focused || doc.hidden || dismissed.current) return;
      start = Date.now();
      timer.current = setTimeout(dismiss, Math.max(0, remaining));
    }
    function enter() { hovered = true; update(); }
    function leave() { hovered = false; update(); }
    function focus() { focused = true; update(); }
    function blur() { focused = false; update(); }
    node.addEventListener('pointerenter', enter);
    node.addEventListener('pointerleave', leave);
    node.addEventListener('focusin', focus);
    node.addEventListener('focusout', blur);
    doc.addEventListener('visibilitychange', update);
    update();
    return () => {
      clearTimeout(timer.current);
      timer.current = undefined;
      node.removeEventListener('pointerenter', enter);
      node.removeEventListener('pointerleave', leave);
      node.removeEventListener('focusin', focus);
      node.removeEventListener('focusout', blur);
      doc.removeEventListener('visibilitychange', update);
    };
  }, [message, duration, tone]);

  return <div data-fjord-material={material} ref={container} data-tone={tone} className={('fj-liquid fj-glass-toast ' + className).trim()}>
    <span aria-hidden="true">{tone === 'success' ? '✓' : tone === 'error' ? '!' : 'i'}</span>
    <div role={tone === 'error' ? 'alert' : 'status'} aria-atomic="true">{message}</div>
    <button type="button" aria-label="Dismiss notification" onClick={dismiss}>×</button>
  </div>;
}
