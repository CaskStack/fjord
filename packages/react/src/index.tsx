import { useId, type ComponentPropsWithRef, type CSSProperties, type ReactNode } from 'react';

function classes(...names: (string | undefined | false)[]) {
  return names.filter(Boolean).join(' ');
}

export type ButtonProps = ComponentPropsWithRef<'button'> & {
  variant?: 'primary' | 'secondary';
};

export function Button({ variant = 'primary', type = 'button', className, ...props }: ButtonProps) {
  return (
    <button {...props} type={type} className={classes('fj-button', className)} data-variant={variant} />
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
