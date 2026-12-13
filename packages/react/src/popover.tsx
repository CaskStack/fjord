import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export type PopoverProps = { trigger: string; children: ReactNode };

/** Contextual help. Without the Popover API the same content expands in flow. */
export function Popover({ trigger, children }: PopoverProps) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  function close() {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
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
      const x = Math.min(rect.left, root.clientWidth - box.offsetWidth - gap);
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
    box.focus({ preventScroll: box.hasAttribute('popover') });
    doc.addEventListener('keydown', escape);
    doc.addEventListener('pointerdown', outside, true);
    doc.addEventListener('focusin', outside, true);

    return () => {
      doc.removeEventListener('keydown', escape);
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
  }, [open]);

  return <>
    <button type="button" ref={button} className="fj-button" data-variant="secondary"
      aria-expanded={open} aria-controls={id} aria-haspopup="dialog"
      onClick={() => setOpen(value => !value)}>
      {trigger}
    </button>
    <div id={id} ref={panel} className="fj-popover" role="dialog" aria-label={trigger}
      aria-describedby={id + '-text'} tabIndex={-1} hidden={!open}>
      <div id={id + '-text'}>{children}</div>
      <button type="button" className="fj-button" data-variant="secondary" onClick={close}>Close</button>
    </div>
  </>;
}
