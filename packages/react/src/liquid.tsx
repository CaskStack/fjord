import { useEffect, useImperativeHandle, useRef, type ComponentPropsWithRef, type Ref } from 'react';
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
