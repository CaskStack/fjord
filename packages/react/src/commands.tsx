import { morph } from '../../dom/morph.js'
import type { MaterialProps } from './material.js';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Toolbar } from './navigation.js';

type Region = MaterialProps & { label?: string; children: ReactNode };

export function GlassNav({ material, label = 'Primary', children }: Region) {
  return <nav data-fjord-material={material} className="fj-navbar fj-glass fj-glass-nav" aria-label={label}>{children}</nav>;
}

/** Place at the end of a scrolling region to keep actions near the lower edge. */
export function FloatingToolbar({ material, label, children }: Region) {
  return <div data-fjord-material={material} className="fj-glass fj-floating-toolbar">
    <Toolbar label={label}>{children}</Toolbar>
  </div>;
}

export type CommandItem = {
  id: string;
  label: string;
  keywords?: readonly string[];
  onSelect: () => void;
};

export type CommandPaletteProps = MaterialProps & {
  items: readonly CommandItem[];
  trigger?: string;
  title?: string;
  placeholder?: string;
  /** Enable the document shortcut for one palette per page. */
  shortcut?: boolean;
  /** Prioritize exact and prefix label matches over keyword-only matches. */
  rankMatches?: boolean;
};

export function CommandPalette({
  material, items, trigger = 'Commands', title = 'Command palette',
  placeholder = 'Search commands', shortcut = false, rankMatches = false,
}: CommandPaletteProps) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const terms = query.trim().toLowerCase().split(/\s+/);
  const matches = items.filter(item => {
    const text = [item.label, ...(item.keywords ?? [])].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
  if (rankMatches && query.trim()) {
    const needle = terms.join(' ');
    function rank(item: CommandItem) {
      const name = item.label.toLowerCase();
      if (name === needle) return 0;
      if (name.startsWith(needle)) return 1;
      return terms.every(term => name.includes(term)) ? 2 : 3;
    }
    matches.sort((a,b) => rank(a) - rank(b));
  }
  const active = matches[index] ? index : 0;
  const optionId = (position: number) => id + '-option-' + position;

  function open() {
    if (!dialog.current || dialog.current.open) return;
    setQuery('');
    setIndex(0);
    dialog.current.showModal();
    morph(dialog.current,dialog.current.previousElementSibling);
    input.current?.focus();
  }

  useEffect(() => {
    const doc = dialog.current?.ownerDocument;
    if (!shortcut || !doc) return;
    function keyboard(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.shiftKey ||
          !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
      if (doc?.querySelector('dialog[open]') || doc?.activeElement?.closest(
        'input, textarea, select, [contenteditable]:not([contenteditable="false"])'
      )) return;
      event.preventDefault();
      open();
    }
    doc.addEventListener('keydown', keyboard);
    return () => doc.removeEventListener('keydown', keyboard);
  }, [shortcut]);

  function select(item: CommandItem) {
    dialog.current?.close();
    item.onSelect();
  }

  return <>
    <button data-fjord-material={material} type="button" className="fj-button" data-variant="secondary"
      aria-haspopup="dialog" aria-controls={id}
      aria-keyshortcuts={shortcut ? 'Control+k Meta+k' : undefined}
      onClick={open}>{trigger}</button>
    <dialog data-fjord-material={material} id={id} ref={dialog} className="fj-modal fj-pane fj-glass fj-commands"
      aria-labelledby={id + '-title'}>
      <div className="fj-modal-heading">
        <h2 id={id + '-title'}>{title}</h2>
        <button type="button" className="fj-button" data-variant="secondary"
          onClick={() => dialog.current?.close()}>Close</button>
      </div>
      <input ref={input} className="fj-input" role="combobox" type="text"
        aria-label={placeholder || 'Search commands'} placeholder={placeholder}
        aria-expanded="true" aria-controls={id + '-list'} aria-autocomplete="list"
        aria-activedescendant={matches.length ? optionId(active) : undefined}
        value={query} autoComplete="off"
        onChange={event => {
          setQuery(event.currentTarget.value);
          setIndex(0);
          dialog.current?.querySelector('[role="listbox"]')?.scrollTo?.(0, 0);
        }}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Enter') {
            event.preventDefault();
            if (matches.length) select(matches[active]);
            return;
          }
          if (!matches.length || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
          event.preventDefault();
          const delta = event.key === 'ArrowUp' ? -1 : 1;
          const next = (active + matches.length + delta) % matches.length;
          setIndex(next);
          event.currentTarget.ownerDocument.getElementById(optionId(next))
            ?.scrollIntoView?.({ block: 'nearest' });
        }} />
      <ul role="listbox" id={id + '-list'} aria-label={title}>
        {matches.map((item, i) => (
          <li key={item.id} id={optionId(i)} role="option" aria-selected={i === active}
            onMouseDown={event => event.preventDefault()}
            onClick={() => select(item)}>{item.label}</li>
        ))}
      </ul>
      <div role="status">{!matches.length && 'No matching commands'}</div>
    </dialog>
  </>;
}

export type ContextCommand = CommandItem & {
  /** Omit for a global action. A scoped action requires at least one matching context. */
  contexts?: readonly string[];
};

export type CommandCenterProps = Omit<CommandPaletteProps, 'items'> & {
  items: readonly ContextCommand[];
  activeContexts: readonly string[];
};

/** Derive the available commands from current page, selection or editing state. */
export function CommandCenter({ items, activeContexts, title = 'Command center',
  trigger = 'Actions', rankMatches = true, ...props }: CommandCenterProps) {
  const active = new Set(activeContexts);
  const local = items.filter(item => item.contexts?.some(scope => active.has(scope)));
  const global = items.filter(item => !item.contexts);
  return <CommandPalette {...props} title={title} trigger={trigger} rankMatches={rankMatches}
    items={[...local, ...global]} />;
}
