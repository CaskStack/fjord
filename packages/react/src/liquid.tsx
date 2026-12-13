import { useEffect, useId, useState, type ReactNode, useImperativeHandle, useRef, type ComponentPropsWithRef, type Ref } from 'react';
import { mountLiquidGlass } from '../../glass/dist/liquid.js';

function useGlass<T extends HTMLElement>(ref: Ref<T> | undefined) {
  const node = useRef<T>(null);
  useImperativeHandle(ref, () => node.current!, []);
  useEffect(() => {
    if (node.current) return mountLiquidGlass(node.current).destroy;
  }, []);
  return node;
}

const classes = (extra = '') => ('fj-liquid ' + extra).trim();

export function GlassButton({ref, className, type = 'button', ...props}: ComponentPropsWithRef<'button'>) {
  return <button {...props} type={type} ref={useGlass(ref)} className={classes(className)} />;
}

export function GlassInput({ref, className, ...props}: ComponentPropsWithRef<'input'>) {
  return <input {...props} ref={useGlass(ref)} className={classes(className)} />;
}

export function GlassSelect({ref, className, ...props}: ComponentPropsWithRef<'select'>) {
  return <select {...props} ref={useGlass(ref)} className={classes(className)} />;
}

export function GlassSwitch({ref, className, ...props}: Omit<ComponentPropsWithRef<'input'>, 'type' | 'role'>) {
  return <input {...props} type="checkbox" role="switch" ref={useGlass(ref)} className={classes(className)} />;
}

export function GlassSlider({ref, className, ...props}: Omit<ComponentPropsWithRef<'input'>, 'type'>) {
  return <input {...props} type="range" ref={useGlass(ref)} className={classes(className)} />;
}

export function GlassButtonGroup({ref, className, ...props}: ComponentPropsWithRef<'div'>) {
  return <div role="group" {...props} ref={useGlass(ref)} className={classes('fj-liquid-group ' + (className || ''))} />;
}

export function GlassCheckbox({ref, className, ...props}: Omit<ComponentPropsWithRef<'input'>, 'type' | 'role'>) {
  return <input {...props} type="checkbox" ref={useGlass(ref)} className={classes(className)} />;
}

export function GlassIconButton({className, ...props}: ComponentPropsWithRef<'button'> & {'aria-label': string}) {
  return <GlassButton {...props} className={('fj-liquid-icon ' + (className || '')).trim()} />;
}

export function GlassBadge({ref, className, ...props}: ComponentPropsWithRef<'span'>) {
  return <span {...props} ref={useGlass(ref)} className={classes('fj-liquid-badge ' + (className || ''))} />;
}

export function GlassTextarea({ref, className, ...props}: ComponentPropsWithRef<'textarea'>) {
  return <textarea {...props} ref={useGlass(ref)} className={classes(className)} />;
}

export type GlassTabsProps = {
  label: string;
  items: readonly { label: string; content: ReactNode; disabled?: boolean }[];
  index?: number;
  defaultIndex?: number;
  onChange?: (index: number) => void;
  className?: string;
};

export function GlassTabs({label, items, index: controlledIndex, defaultIndex = 0, onChange, className}: GlassTabsProps) {
  const id = useId();
  const [internal, select] = useState(defaultIndex);
  const selected = controlledIndex ?? internal;
  const enabled = items.flatMap((item, i) => item.disabled ? [] : [i]);
  const active = enabled.includes(selected) ? selected : enabled[0];
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  if (!items.length) return null;
  function activate(index: number) {
    if (index === active || !enabled.includes(index)) return;
    if (controlledIndex === undefined) select(index);
    onChange?.(index);
  }
  return <div className={('fj-liquid-tabs ' + (className || '')).trim()}>
    <GlassButtonGroup role="tablist" aria-label={label}>
      {items.map((item, i) => (
        <button type="button" role="tab" key={i} ref={node => { buttons.current[i] = node; }}
          id={id + '-tab-' + i} aria-controls={id + '-panel-' + i}
          aria-selected={active === i} tabIndex={active === i ? 0 : -1}
          disabled={item.disabled} onClick={() => activate(i)}
          onKeyDown={event => {
            if (event.altKey || event.metaKey || event.ctrlKey || !enabled.length) return;
            const target = event.currentTarget;
            const rtl = target.ownerDocument.defaultView?.getComputedStyle(target).direction === 'rtl'
              || target.closest<HTMLElement>('[dir]')?.dir === 'rtl';
            const step = rtl ? -1 : 1;
            const index = enabled.indexOf(i);
            const n = enabled.length;
            let next;
            switch (event.key) {
              case 'Home': next = enabled[0]; break;
              case 'End': next = enabled[n - 1]; break;
              case 'ArrowRight': next = enabled[(index + step + n) % n]; break;
              case 'ArrowLeft': next = enabled[(index - step + n) % n]; break;
              default: return;
            }
            event.preventDefault();
            buttons.current[next]?.focus();
            activate(next);
          }}>{item.label}</button>
      ))}
    </GlassButtonGroup>
    {items.map((item, i) => (
      <div role="tabpanel" key={i} tabIndex={0} hidden={active !== i}
        id={id + '-panel-' + i} aria-labelledby={id + '-tab-' + i}>{item.content}</div>
    ))}
  </div>;
}
