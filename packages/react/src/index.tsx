import type { MaterialProps } from './material.js';
import { mountDots } from '../../orbs/dist/dots.js';
import { useId, useEffect, useRef, type ComponentPropsWithRef, type CSSProperties, type ReactNode } from 'react';

function classes(...names: (string | undefined | false)[]) {
  return names.filter(Boolean).join(' ');
}

export { FjordProvider, type FjordProviderProps, type FjordMaterial, type FjordBackground } from './material.js';

export type ButtonProps = MaterialProps & ComponentPropsWithRef<'button'> & {
  variant?: 'primary' | 'secondary';
};

export function Button({ material, variant = 'primary', type = 'button', className, ...props }: ButtonProps) {
  return (
    <button data-fjord-material={material} {...props} type={type} className={classes('fj-button', className)} data-variant={variant} />
  );
}

export type CardProps = MaterialProps & ComponentPropsWithRef<'div'> & { glass?: boolean };

export function Card({ material, glass = false, className, ...props }: CardProps) {
  return <div data-fjord-material={material} {...props} className={classes('fj-card', glass && 'fj-glass', className)} />;
}

export type TextFieldProps = MaterialProps & Omit<ComponentPropsWithRef<'input'>, 'children' | 'type'> & {
  label: ReactNode;
  type?: 'text' | 'search' | 'email' | 'url' | 'tel' | 'password' | 'number';
  floatingLabel?: boolean;
  description?: string;
  error?: string;
};

export function TextField({
  material, label, floatingLabel, description, error, className, type = 'text', id, ...props
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const describedBy = classes(
    props['aria-describedby'],
    description && `${inputId}-description`,
    error && `${inputId}-error`,
  );

  return (
    <div className={classes('fj-field', floatingLabel && 'fj-floating-label')}>
      <label htmlFor={inputId}>{label}</label>
      {description && <span id={`${inputId}-description`}>{description}</span>}
      <input
        data-fjord-material={material}
        {...props}
        placeholder={floatingLabel ? props.placeholder || ' ' : props.placeholder}
        type={type}
        id={inputId}
        className={classes('fj-input', className)}
        aria-describedby={describedBy || undefined}
        aria-invalid={error ? true : props['aria-invalid']}
      />
      {error && <span id={`${inputId}-error`} role="alert">{error}</span>}
    </div>
  );
}

const statusLabels = {
  working: 'Working',
  solving: 'Solving',
  connecting: 'Connecting',
  weaving: 'Weaving',
  breathing: 'Breathing',
  shaping: 'Shaping',
  idle: 'Ready',
  thinking: 'Thinking',
  searching: 'Searching',
  composing: 'Composing',
  listening: 'Listening',
  speaking: 'Speaking',
  success: 'Completed',
  error: 'Something went wrong',
};

export type OrbAppearance = 'dots' | 'aurora' | 'glacier' | 'plasma' | 'nebula';
export type OrbState = keyof typeof statusLabels;
export type ThinkingOrbProps = {
  ref?: ComponentPropsWithRef<"span">["ref"];
  state?: OrbState;
  /** Normalized voice level, from silence (0) to peak (1). */
  amplitude?: number;
  appearance?: OrbAppearance;
  size?: number;
  label?: string;
  className?: string;
};

const visuallyHidden: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
};

export function ThinkingOrb({ ref, state = 'idle', amplitude = 0, appearance, size = 64, label, className }: ThinkingOrbProps) {
  const anchor = useRef<HTMLSpanElement>(null);
  const dots = useRef<ReturnType<typeof mountDots>>(undefined);
  const active = appearance === 'dots' && state !== 'success' && state !== 'error';
  useEffect(() => {
    if (!active || !anchor.current) return;
    dots.current = mountDots(anchor.current.parentElement!);
    return () => { dots.current?.destroy(); dots.current = undefined; };
  }, [active]);
  useEffect(() => { dots.current?.refresh(); }, [state, size]);
  const style: CSSProperties & { '--fj-orb-size': string; '--fj-amplitude': number } = {
    '--fj-orb-size': `${size}px`,
    '--fj-amplitude': Number.isFinite(amplitude) ? Math.min(1, Math.max(0, amplitude)) : 0,
  };
  return (
    <span ref={ref} role="status" className={classes('fj-orb', className)} data-state={state} data-appearance={appearance} style={style}>
      <span ref={anchor} aria-hidden="true" className="fj-wave" />
      <span style={visuallyHidden}>{label ?? statusLabels[state]}</span>
    </span>
  );
}

export * from './controls.js'
export * from './navigation.js'
export * from './table.js'
export * from './calendar.js'

export * from './commands.js'
export * from './charts.js'
export * from './popover.js'
export * from './activity.js'
export * from './liquid.js'

export * from './overlays.js'
export * from './dock.js'
export * from './pickers.js'
export * from './editor.js'
export * from './choices.js'
export * from './upload.js'
export * from './notifications.js'
export * from './kanban.js'
export * from './tree.js'
export * from './grid.js'
export * from './segments.js'
export * from './split.js'
export * from './dashboard.js'
export * from './analytics.js'
export * from './agent.js'
export * from './chat.js'
export * from './floating.js'

export * from './actions.js'
export * from './micro.js'
export * from './ambient.js'
