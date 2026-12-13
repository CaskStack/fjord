import type { MaterialProps } from './material.js';
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { mountLiquidGlass } from '../../glass/dist/liquid.js';
import { GlassButton, GlassIconButton } from './liquid.js';

export type GlassDropdownProps = MaterialProps & {
  label: string;
  /** Also open at a secondary click or with Shift+F10 on the trigger. */
  contextMenu?: boolean;
  items: readonly { label: string; onSelect: () => void; disabled?: boolean }[];
};

export function GlassDropdown({material, label, items, contextMenu}: GlassDropdownProps) {
  const id = useId();
  const anchor = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [start, setStart] = useState<'first' | 'last' | null>(null);
  const pointer = useRef<{x:number; y:number} | null>(null);
  const enabled = items.some(item => !item.disabled);
  const open = enabled && start !== null;

  function dismiss() {
    setStart(null);
    // A menu action may open a modal. Give it a lasting return target first.
    anchor.current?.focus({preventScroll: true});
  }

  useLayoutEffect(() => {
    if (!enabled) setStart(null);
    if (!open) return;
    const trigger = anchor.current!;
    const panel = menu.current!;
    const doc = trigger.ownerDocument;
    const win = doc.defaultView!;
    const root = doc.documentElement;

    const offset = pointer.current;
    pointer.current = null;
    function place() {
      const rect = trigger.getBoundingClientRect();
      const left = offset ? rect.left + offset.x : win.getComputedStyle(trigger).direction === 'rtl'
        ? rect.right - panel.offsetWidth : rect.left;
      const top = offset ? rect.top + offset.y : rect.bottom + panel.offsetHeight + 16 <= root.clientHeight
        ? rect.bottom + 8 : rect.top - panel.offsetHeight - 8;
      panel.style.left = Math.max(8, Math.min(left, root.clientWidth - panel.offsetWidth - 8)) + 'px';
      panel.style.top = Math.max(8, Math.min(top, root.clientHeight - panel.offsetHeight - 8)) + 'px';
    }

    function outside(event: Event) {
      const path = event.composedPath();
      if (!path.includes(panel) && !path.includes(trigger)) setStart(null);
    }

    if (typeof panel.showPopover === 'function' && typeof panel.hidePopover === 'function') {
      panel.setAttribute('popover', 'manual');
      try { panel.showPopover(); } catch { panel.removeAttribute('popover'); }
    }
    let observer: ResizeObserver | undefined;
    if (panel.hasAttribute('popover')) {
      place();
      win.addEventListener('scroll', place, true);
      win.addEventListener('resize', place);
      if (win.ResizeObserver) {
        observer = new win.ResizeObserver(place);
        observer.observe(panel);
        observer.observe(trigger);
      }
    }
    const glass = mountLiquidGlass(panel);
    const actions = panel.querySelectorAll<HTMLButtonElement>('button:enabled');
    actions[start === 'last' ? actions.length - 1 : 0]?.focus();
    doc.addEventListener('pointerdown', outside, true);
    doc.addEventListener('focusin', outside, true);
    return () => {
      glass.destroy();
      observer?.disconnect();
      win.removeEventListener('resize', place);
      win.removeEventListener('scroll', place, true);
      doc.removeEventListener('pointerdown', outside, true);
      doc.removeEventListener('focusin', outside, true);
      if (panel.hasAttribute('popover')) {
        if (panel.isConnected && panel.matches(':popover-open')) panel.hidePopover();
        panel.removeAttribute('popover');
      }
    };
  }, [open, enabled, start]);

  return <div data-fjord-material={material} className="fj-glass-dropdown">
    <GlassButton ref={anchor} aria-controls={id} aria-haspopup="menu" aria-expanded={open}
      disabled={!enabled} onClick={() => setStart(open ? null : 'first')}
      onContextMenu={event => {
        if (!enabled || !contextMenu) return;
        event.preventDefault();
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.button === 2) pointer.current = {x:event.clientX - rect.left, y:event.clientY - rect.top};
        setStart('first');
      }}
      onKeyDown={event => {
        if (contextMenu && (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) {
          event.preventDefault();
          setStart('first');
          return;
        }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          setStart(event.key === 'ArrowDown' ? 'first' : 'last');
        }
      }}>
      {label}<span aria-hidden="true" className="fj-glass-chevron" />
    </GlassButton>
    <div ref={menu} id={id} hidden={!open} role="menu" aria-label={label}
      className="fj-liquid fj-glass-menu" onKeyDown={event => {
        if (event.key === 'Tab') {
          dismiss();
          return;
        }
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          dismiss();
          return;
        }
        const actions = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'));
        const i = actions.indexOf(event.target as HTMLButtonElement);
        const n = actions.length;
        let next: number;
        switch (event.key) {
          case 'ArrowDown': next = (i + 1) % n; break;
          case 'ArrowUp': next = (i + n - 1) % n; break;
          case 'Home': next = 0; break;
          case 'End': next = n - 1; break;
          default: {
            if (event.key.length !== 1 || event.key === ' ') return;
            const match = actions.slice(i + 1).concat(actions.slice(0, i + 1))
              .find(action => action.textContent?.trim().toLowerCase().startsWith(event.key.toLowerCase()));
            if (!match) return;
            next = actions.indexOf(match);
          }
        }
        event.preventDefault();
        event.stopPropagation();
        actions[next]?.focus();
      }}>
      {items.map((item, i) => <button key={i} type="button" role="menuitem" tabIndex={-1}
        disabled={item.disabled} onClick={() => {
          dismiss();
          item.onSelect();
        }}>{item.label}</button>)}
    </div>
  </div>;
}

export type GlassDialogProps = MaterialProps & {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
};

export function GlassDialog({material, open, onClose, title, children}: GlassDialogProps) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const box = ref.current!;
    const previous = box.ownerDocument.activeElement as HTMLElement | null;
    if (typeof box.showModal === 'function') box.showModal();
    else {
      box.setAttribute('open', '');
      box.querySelector('button')?.focus();
    }
    const glass = mountLiquidGlass(box);
    return () => {
      glass.destroy();
      if (box.open && typeof box.close === 'function') box.close();
      else box.removeAttribute('open');
      // React may restore the old focused child during the DOM commit.
      queueMicrotask(() => {
        if (!box.open && previous?.isConnected &&
          (box.contains(box.ownerDocument.activeElement) || box.ownerDocument.activeElement === box.ownerDocument.body)) {
          previous.focus?.({preventScroll: true});
        }
      });
    };
  }, [open]);

  return <dialog data-fjord-material={material} ref={ref} aria-labelledby={id} className="fj-liquid fj-glass-dialog"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClose={event => { if (open && !event.currentTarget.open) onClose(); }}
    onKeyDown={event => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    }}
    onClick={event => {
      if (event.target !== event.currentTarget) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) onClose();
    }}>
    <div className="fj-glass-heading">
      <h2 id={id}>{title}</h2>
      <GlassIconButton aria-label="Close" onClick={onClose}><span aria-hidden="true">×</span></GlassIconButton>
    </div>
    {children}
  </dialog>;
}
