import type { MaterialProps } from './material.js';
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export type PopoverProps = MaterialProps & { trigger: string; children: ReactNode; tooltip?: boolean };

/** Contextual help. Without the Popover API the same content expands in flow. */
export function Popover({ material, trigger, children, tooltip = false }: PopoverProps) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  // Let the pointer cross the gap to read a tooltip without moving focus.
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hover = tooltip ? {
    onPointerEnter: () => { clearTimeout(timer.current); setOpen(true); },
    onPointerLeave: () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        if (!button.current?.matches(':focus')) setOpen(false);
      }, 200);
    },
  } : undefined;

  function close() {
    setOpen(false);
    if (!tooltip) button.current?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    if (!open || !panel.current || !button.current) return;
    const box = panel.current;
    const anchor = button.current;
    const doc = anchor.ownerDocument;
    const view = doc.defaultView!;
    const root = doc.documentElement;

    // Manual mode lets the same light dismissal and focus rules work in both paths.
    if (typeof box.showPopover === 'function' && typeof box.hidePopover === 'function') {
      box.setAttribute('popover', 'manual');
      try {
        box.showPopover();
      } catch {
        box.removeAttribute('popover');
      }
    }

    function place() {
      if (!anchor.getClientRects().length) {
        setOpen(false);
        return;
      }
      const rect = anchor.getBoundingClientRect();
      const gap = 8;
      const left = view.getComputedStyle(anchor).direction === 'rtl' ? rect.right - box.offsetWidth : rect.left;
      const x = Math.min(left, root.clientWidth - box.offsetWidth - gap);
      const below = rect.bottom + gap;
      const y = below + box.offsetHeight <= root.clientHeight - gap
        ? below : rect.top - gap - box.offsetHeight;
      box.style.left = Math.max(gap, x) + 'px';
      box.style.top = Math.max(gap, Math.min(y, root.clientHeight - box.offsetHeight - gap)) + 'px';
    }
    function outside(event: Event) {
      const path = event.composedPath();
      if (!path.includes(box) && !path.includes(anchor)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        close();
      }
    }

    let observer: ResizeObserver | undefined;
    if (box.hasAttribute('popover')) {
      place();
      view.addEventListener('scroll', place, true);
      view.addEventListener('resize', place);
      if (view.ResizeObserver) {
        observer = new view.ResizeObserver(place);
        observer.observe(box);
        observer.observe(anchor);
      }
    }
    if (!tooltip) box.focus({ preventScroll: box.hasAttribute('popover') });
    doc.addEventListener('keydown', escape, tooltip);
    doc.addEventListener('pointerdown', outside, true);
    doc.addEventListener('focusin', outside, true);

    return () => {
      clearTimeout(timer.current);
      doc.removeEventListener('keydown', escape, tooltip);
      doc.removeEventListener('pointerdown', outside, true);
      doc.removeEventListener('focusin', outside, true);
      view.removeEventListener('scroll', place, true);
      view.removeEventListener('resize', place);
      observer?.disconnect();
      if (box.hasAttribute('popover')) {
        if (box.isConnected && box.matches(':popover-open')) box.hidePopover();
        box.removeAttribute('popover');
      }
    };
  }, [open, tooltip]);

  return <>
    <button data-fjord-material={material} type="button" ref={button} className="fj-button" data-variant="secondary"
      {...hover}
      aria-describedby={tooltip ? id : undefined}
      aria-expanded={tooltip ? undefined : open} aria-controls={tooltip ? undefined : id}
      aria-haspopup={tooltip ? undefined : 'dialog'}
      onFocus={() => { if (tooltip) setOpen(true); }}
      onClick={() => setOpen(value => tooltip || !value)}>
      {trigger}
    </button>
    <div data-fjord-material={material} id={id} ref={panel} className="fj-popover fj-pane" {...hover}
      role={tooltip ? 'tooltip' : 'dialog'} aria-label={tooltip ? undefined : trigger}
      aria-describedby={tooltip ? undefined : id + '-text'} tabIndex={tooltip ? undefined : -1} hidden={!open}
      onKeyDown={event => {
        // Give help inside a dialog the first chance to handle Escape.
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}>
      <div id={id + '-text'}>{children}</div>
      {!tooltip && <button type="button" className="fj-button" data-variant="secondary" onClick={close}>Close</button>}
    </div>
  </>;
}
