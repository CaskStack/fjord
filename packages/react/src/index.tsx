import { useId, type ComponentPropsWithRef, type CSSProperties, type ReactNode } from 'react';

function classes(...names: (string | undefined | false)[]) {
  return names.filter(Boolean).join(' ');
}

export type ButtonProps = ComponentPropsWithRef<'button'> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
};

export function Button({ variant = 'primary', type = 'button', className, loading = false, disabled, ...props }: ButtonProps) {
  return (
    <button {...props} type={type} className={classes('fj-button', className)} data-variant={variant} disabled={disabled || loading} aria-busy={loading || props['aria-busy']} />
  );
}

export type CardProps = ComponentPropsWithRef<'div'> & { glass?: boolean };

export function Card({ glass = false, className, ...props }: CardProps) {
  return <div {...props} className={classes('fj-card', glass && 'fj-glass', className)} />;
}

export type TextFieldProps = Omit<ComponentPropsWithRef<'input'>, 'children' | 'type'> & {
  label: ReactNode;
  type?: 'text' | 'search' | 'email' | 'url' | 'tel' | 'password';
  description?: string;
  error?: string;
};

export function TextField({
  label, description, error, className, type = 'text', id, ...props
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const describedBy = classes(
    props['aria-describedby'],
    description && `${inputId}-description`,
    error && `${inputId}-error`,
  );

  return (
    <div className="fj-field">
      <label htmlFor={inputId}>{label}</label>
      {description && <span id={`${inputId}-description`}>{description}</span>}
      <input
        {...props}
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
  idle: 'Ready',
  thinking: 'Thinking',
  success: 'Completed',
  error: 'Something went wrong',
};

export type OrbAppearance = 'aurora' | 'glacier' | 'plasma';
export type OrbState = keyof typeof statusLabels;
export type ThinkingOrbProps = {
  state?: OrbState;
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

export function ThinkingOrb({ state = 'idle', appearance, size = 64, label, className }: ThinkingOrbProps) {
  const style: CSSProperties & { '--fj-orb-size': string } = { '--fj-orb-size': `${size}px` };
  return (
    <span role="status" className={classes('fj-orb', className)} data-state={state} data-appearance={appearance} style={style}>
      <span style={visuallyHidden}>{label ?? statusLabels[state]}</span>
    </span>
  );
}

export type BadgeProps = ComponentPropsWithRef<'span'> & {
  tone?: 'neutral' | 'success' | 'danger';
};
export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  return <span {...props} className={classes('fj-badge', className)} data-tone={tone} />;
}

export type AvatarProps = Omit<ComponentPropsWithRef<'span'>, 'children'> & {
  name: string;
  initials?: string;
};
export function Avatar({ name, initials, className, ...props }: AvatarProps) {
  const fallback = name.trim().split(/\s+/u).filter(Boolean).slice(0, 2)
    .map(word => Array.from(word)[0]).join('').toLocaleUpperCase();
  return <span {...props} role="img" aria-label={name} className={classes('fj-avatar', className)}>{initials ?? fallback}</span>;
}

type FieldDetails = { label: ReactNode; description?: string; error?: string };
export type CheckboxProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'children'> & FieldDetails;
function CheckControl({ label, description, error, id, className, ...props }: CheckboxProps, isSwitch: boolean) {
  const generated = useId();
  const inputId = id ?? generated;
  const describedBy = classes(props['aria-describedby'], description && inputId + '-description', error && inputId + '-error');
  return <div className="fj-field">
    <label className="fj-check-label" htmlFor={inputId}>
      <input {...props} id={inputId} type="checkbox" role={isSwitch ? 'switch' : undefined}
        className={classes(isSwitch ? 'fj-switch' : 'fj-checkbox', className)}
        aria-describedby={describedBy || undefined} aria-invalid={error ? true : props['aria-invalid']} />
      {label}
    </label>
    {description && <span id={inputId + '-description'}>{description}</span>}
    {error && <span id={inputId + '-error'} role="alert">{error}</span>}
  </div>;
}
export function Checkbox(props: CheckboxProps) { return <CheckField {...props} isSwitch={false} />; }
export function Switch(props: CheckboxProps) { return <CheckField {...props} isSwitch />; }
function CheckField({ isSwitch, ...props }: CheckboxProps & { isSwitch: boolean }) {
  return CheckControl(props, isSwitch);
}
export type SelectProps = ComponentPropsWithRef<'select'> & FieldDetails;
export function Select({ label, description, error, id, className, children, ...props }: SelectProps) {
  const generated = useId();
  const inputId = id ?? generated;
  const describedBy = classes(props['aria-describedby'], description && inputId + '-description', error && inputId + '-error');
  return <div className="fj-field">
    <label htmlFor={inputId}>{label}</label>
    {description && <span id={inputId + '-description'}>{description}</span>}
    <select {...props} id={inputId} className={classes('fj-input', className)}
      aria-describedby={describedBy || undefined} aria-invalid={error ? true : props['aria-invalid']}>{children}</select>
    {error && <span id={inputId + '-error'} role="alert">{error}</span>}
  </div>;
}
