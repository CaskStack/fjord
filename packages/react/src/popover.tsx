import { anchorPanel } from './anchor.js';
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
  // After Escape, only leaving and re-entering, refocusing or clicking reopens help.
  const dismissed = useRef(false);
  const suppressHover = useRef(false);
  const hover = tooltip ? {
    onPointerEnter: (event: React.PointerEvent) => {
      clearTimeout(timer.current);
      // Entering the panel keeps help open, even across the gap. Only the
      // trigger can open it again after Escape starts the exit animation.
      if (event.currentTarget === button.current && !suppressHover.current) setOpen(true);
    },
    onPointerLeave: (event: React.PointerEvent) => {
      if (event.currentTarget === button.current) suppressHover.current = false;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        if (!button.current?.matches(':focus')) setOpen(false);
      }, 200);
    },
  } : undefined;

  function close() {
    if (tooltip) {
      dismissed.current = true;
      // Keyboard dismissal with the pointer elsewhere leaves the first hover available.
      suppressHover.current = !!(button.current?.matches(':hover') || panel.current?.matches(':hover'));
    }
    setOpen(false);
    if (!tooltip) button.current?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    if (!open || !panel.current || !button.current) return;
    const box = panel.current;
    const anchor = button.current;
    const doc = anchor.ownerDocument;

    // Manual mode lets the same light dismissal and focus rules work in both paths.
    if (typeof box.showPopover === 'function' && typeof box.hidePopover === 'function') {
      box.setAttribute('popover', 'manual');
      try {
        box.showPopover();
      } catch {
        box.removeAttribute('popover');
      }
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

    const release = anchorPanel(anchor, box, () => setOpen(false));
    if (!tooltip) box.focus({ preventScroll: box.hasAttribute('popover') });
    doc.addEventListener('keydown', escape, tooltip);
    doc.addEventListener('pointerdown', outside, true);
    doc.addEventListener('focusin', outside, true);

    return () => {
      clearTimeout(timer.current);
      doc.removeEventListener('keydown', escape, tooltip);
      doc.removeEventListener('pointerdown', outside, true);
      doc.removeEventListener('focusin', outside, true);
      release?.();
      if (box.hasAttribute('popover')) {
        if (box.isConnected && box.matches(':popover-open')) box.hidePopover();
      }
    };
  }, [open, tooltip]);

  return <>
    <button data-fjord-material={material} type="button" ref={button} className="fj-button" data-variant="secondary"
      {...hover}
      aria-describedby={tooltip ? id : undefined}
      aria-expanded={tooltip ? undefined : open} aria-controls={tooltip ? undefined : id}
      aria-haspopup={tooltip ? undefined : 'dialog'}
      onFocus={() => { if (tooltip && !dismissed.current) setOpen(true); }}
      onBlur={event => { if (event.currentTarget.ownerDocument.activeElement !== event.currentTarget) dismissed.current = false; }}
      onClick={() => { dismissed.current = false; setOpen(value => tooltip || !value); }}>
      {trigger}
    </button>
    <div data-fjord-material={material} id={id} ref={panel} className="fj-popover fj-pane" {...hover}
      role={tooltip ? 'tooltip' : 'dialog'} aria-label={tooltip ? undefined : trigger}
      aria-describedby={tooltip ? undefined : id + '-text'} tabIndex={tooltip ? undefined : -1} hidden={!open} inert={!open}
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
