import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

type Region = { label?: string; children: ReactNode };
type Heading = { title: string; description?: ReactNode; actions?: ReactNode };
type Panels = { items: readonly { label: string; content: ReactNode }[] };

export function AppShell({ header, sidebar, children, mainAs: Content = 'main' }: {
  header?: ReactNode; sidebar?: ReactNode; children: ReactNode; mainAs?: 'main' | 'div';
}) {
  const main = useId();
  const Header = Content === 'main' ? 'header' : 'div';
  return <div className="fj-shell">
    <a className="fj-skip" href={'#' + main}>Skip to content</a>
    {header && <Header>{header}</Header>}
    <div className="fj-workspace">
      {sidebar && <div className="fj-rail">{sidebar}</div>}
      <Content className="fj-shell-content" id={main} tabIndex={-1}>{children}</Content>
    </div>
  </div>;
}

export function Navbar({ label = 'Primary', children }: Region) {
  return <nav className="fj-navbar" aria-label={label}>{children}</nav>;
}

export function Sidebar({ label = 'Workspace', children }: Region) {
  return <nav className="fj-sidebar" aria-label={label}>{children}</nav>;
}

export function Breadcrumb({ items }: {
  items: readonly { label: string; href?: string }[];
}) {
  if (!items.length) return null;
  return <nav aria-label="Breadcrumb" className="fj-breadcrumb">
    <ol>{items.map(({ label, href }, i) => (
      <li key={i}>
        {i > 0 && <span aria-hidden="true"> / </span>}
        {i === items.length - 1 ? <span aria-current="page">{label}</span> :
          href ? <a href={href}>{label}</a> : label}
      </li>
    ))}</ol>
  </nav>;
}

export function PageHeader({ title, description, actions }: Heading) {
  return <div className="fj-page-header">
    <div><h1>{title}</h1>{description && <div>{description}</div>}</div>
    {actions}
  </div>;
}

export function EmptyState({ title, description, actions }: Heading) {
  return <div className="fj-empty">
    <h2>{title}</h2>
    {description && <div>{description}</div>}
    {actions}
  </div>;
}

export function Tabs({ label = 'Sections', items, defaultIndex = 0, onSelect }: Panels & {
  label?: string; defaultIndex?: number; onSelect?: (index: number) => void;
}) {
  const id = useId();
  const [index, setIndex] = useState(defaultIndex);
  if (!items.length) return null;
  const active = items[index] ? index : 0;
  function activate(next: number) {
    if (next === active) return;
    setIndex(next);
    onSelect?.(next);
  }
  return <div className="fj-tabs">
    <div role="tablist" aria-label={label}>
      {items.map(({ label: name }, i) => (
        <button type="button" key={i} role="tab" id={id + '-tab-' + i}
          aria-selected={active === i} aria-controls={id + '-pane-' + i}
          tabIndex={active === i ? 0 : -1} onClick={() => activate(i)}
          onKeyDown={event => {
            const len = items.length;
            const target = event.currentTarget;
            const step = target.closest<HTMLElement>('[dir]')?.dir === 'rtl' ? -1 : 1;
            let next;
            switch (event.key) {
              case 'Home': next = 0; break;
              case 'End': next = len - 1; break;
              case 'ArrowRight': next = (i + step + len) % len; break;
              case 'ArrowLeft': next = (i - step + len) % len; break;
              default: return;
            }
            event.preventDefault();
            target.ownerDocument.getElementById(id + '-tab-' + next)?.focus();
            activate(next);
          }}>{name}</button>
      ))}
    </div>
    {items.map(({ content }, i) => (
      <div key={i} role="tabpanel" tabIndex={0} hidden={active !== i}
        id={id + '-pane-' + i} aria-labelledby={id + '-tab-' + i}>{content}</div>
    ))}
  </div>;
}

export function Pagination({ page, totalPages, onPageChange }: {
  page: number; totalPages: number; onPageChange: (page: number) => void;
}) {
  if (totalPages < 1) return null;
  const current = Math.max(1, Math.min(totalPages, page));
  return <nav className="fj-pagination" aria-label="Pagination">
    <button type="button" className="fj-button" data-variant="secondary"
      disabled={current === 1} onClick={() => onPageChange(current - 1)}>Previous</button>
    <span aria-live="polite">Page {current} of {totalPages}</span>
    <button type="button" className="fj-button" data-variant="secondary"
      disabled={current === totalPages} onClick={() => onPageChange(current + 1)}>Next</button>
  </nav>;
}

/** A toolbar for action buttons and links. */
export function Toolbar({ label = 'Actions', children }: Region) {
  return <div role="toolbar" className="fj-toolbar" aria-label={label} onKeyDown={event => {
    const actions = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:enabled, a[href]'))
      .filter(action => !action.closest('[hidden], [inert], dialog:not([open])'));
    const i = actions.indexOf(event.target as HTMLElement);
    if (i < 0) return;
    const step = event.currentTarget.closest<HTMLElement>('[dir]')?.dir === 'rtl' ? -1 : 1;
    let next;
    switch (event.key) {
      case 'Home': next = 0; break;
      case 'End': next = actions.length - 1; break;
      case 'ArrowRight': next = (i + step + actions.length) % actions.length; break;
      case 'ArrowLeft': next = (i - step + actions.length) % actions.length; break;
      default: return;
    }
    event.preventDefault();
    actions[next].focus();
  }}>{children}</div>;
}

/** A disclosure menu. Links and buttons retain their native keyboard behavior. */
export function Menu({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const menu = ref.current!;
    function dismiss(event: Event) {
      if (menu.open && !menu.contains(event.target as Node)) menu.open = false;
    }
    const doc = menu.ownerDocument;
    doc.addEventListener('pointerdown', dismiss);
    doc.addEventListener('focusin', dismiss);
    return () => {
      doc.removeEventListener('pointerdown', dismiss);
      doc.removeEventListener('focusin', dismiss);
    };
  }, []);
  return <details className="fj-menu" ref={ref} onKeyDown={event => {
    if (event.key === 'Escape' && event.currentTarget.open) {
      event.preventDefault();
      event.currentTarget.open = false;
      event.currentTarget.querySelector('summary')?.focus();
    }
  }}>
    <summary>{label}</summary>
    <div onClick={event => {
      if (ref.current && (event.target as Element).closest('a, button')) {
        ref.current.open = false;
        ref.current.querySelector('summary')?.focus();
      }
    }}>{children}</div>
  </details>;
}

type ModalProps = { trigger: ReactNode; title: string; children: ReactNode };

function Modal({ trigger, title, children, drawer }: ModalProps & { drawer?: boolean }) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" className="fj-button" data-variant="secondary" aria-haspopup="dialog"
      onClick={() => ref.current?.showModal()}>{trigger}</button>
    <dialog className={drawer ? 'fj-modal fj-drawer' : 'fj-modal'} ref={ref} aria-labelledby={id}>
      <div className="fj-modal-heading">
        <h2 id={id}>{title}</h2>
        <button type="button" className="fj-button" data-variant="secondary"
          onClick={() => ref.current?.close()}>Close</button>
      </div>
      {children}
    </dialog>
  </>;
}

export function Dialog(props: ModalProps) {
  return <Modal {...props} />;
}

export function Drawer(props: ModalProps) {
  return <Modal {...props} drawer />;
}

export function Accordion({ items }: Panels) {
  const group = useId();
  return <div className="fj-accordion">
    {items.map(({ label, content }, i) => (
      <details key={i} name={group}><summary>{label}</summary><div>{content}</div></details>
    ))}
  </div>;
}

export function Collapsible({ label, children, defaultOpen = false }: {
  label: string; children: ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return <details className="fj-collapsible" open={open} onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>{label}</summary>
    <div>{children}</div>
  </details>;
}
