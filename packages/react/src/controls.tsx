import type { MaterialProps } from './material.js';
import { useId, useState, type ComponentPropsWithRef, type ReactNode } from 'react';
import { playFjordSound } from './feel.js';

function cx(base: string, extra?: string) {
  return extra ? base + ' ' + extra : base;
}

export function Field({ material, className, ...props }: MaterialProps & ComponentPropsWithRef<'div'>) {
  return <div data-fjord-material={material} {...props} className={cx('fj-field', className)} />;
}

export function Label({ className, ...props }: ComponentPropsWithRef<'label'>) {
  return <label {...props} className={cx('fj-label', className)} />;
}

type FieldInfo = MaterialProps & {
  label: ReactNode;
  description?: string;
  error?: string;
};

function FieldFrame({ label, description, error, id, children }: FieldInfo & {
  id: string;
  children: ReactNode;
}) {
  return (
    <Field>
      <Label htmlFor={id}>{label}</Label>
      {description && <span id={id + '-description'}>{description}</span>}
      {children}
      {error && <span role="alert" id={id + '-error'}>{error}</span>}
    </Field>
  );
}

function useControl(info: FieldInfo & { id?: string; className?: string; 'aria-describedby'?: string }) {
  const generated = useId();
  const id = info.id ?? generated;
  const describedBy = [
    info['aria-describedby'],
    info.description && id + '-description',
    info.error && id + '-error',
  ].filter(Boolean).join(' ');
  return {
    id,
    className: cx('fj-input', info.className),
    'aria-describedby': describedBy || undefined,
    ...(info.error ? { 'aria-invalid': true } : {}),
  };
}

export type TextareaProps = FieldInfo & Omit<ComponentPropsWithRef<'textarea'>, 'children'>;
export function Textarea(props: TextareaProps) {
  const { material, label, description, error, ...input } = props;
  const control = useControl(props);
  return (
    <FieldFrame id={control.id} label={label} description={description} error={error}>
      <textarea rows={4} data-fjord-material={material} {...input} {...control} />
    </FieldFrame>
  );
}

export type SelectProps = FieldInfo & ComponentPropsWithRef<'select'>;
export function Select(props: SelectProps) {
  const { material, label, description, error, ...input } = props;
  const control = useControl(props);
  return (
    <FieldFrame id={control.id} label={label} description={description} error={error}>
      <select data-fjord-material={material} {...input} {...control} />
    </FieldFrame>
  );
}

export type CheckboxProps = MaterialProps & Omit<ComponentPropsWithRef<'input'>, 'type' | 'children' | 'role'> & {
  label: ReactNode;
};

export function Checkbox({ material, label, className, ...props }: CheckboxProps) {
  return (
    <label className="fj-choice">
      <input data-fjord-material={material} {...props} className={cx('fj-choice-input', className)} type="checkbox" />
      {label}
    </label>
  );
}

export function Switch({ material, label, className, ...props }: CheckboxProps) {
  const { onChange } = props;
  return (
    <label className="fj-choice">
      <input data-fjord-material={material} {...props} className={cx('fj-choice-input', className)} type="checkbox" role="switch"
        onChange={event => {
          // Silent unless an ancestor opts in with data-fjord-sound="on".
          playFjordSound(event.currentTarget, event.currentTarget.checked ? 'on' : 'off');
          onChange?.(event);
        }} />
      {label}
    </label>
  );
}

export type RadioGroupProps = MaterialProps & Omit<ComponentPropsWithRef<'fieldset'>, 'children' | 'name' | 'defaultValue'> & {
  name: string;
  label: ReactNode;
  options: readonly { label: ReactNode; value: string; disabled?: boolean }[];
  value?: string;
  defaultValue?: string;
  required?: boolean;
  onValueChange?: (value: string) => void;
};

export function RadioGroup({
  material, label, name, options, value, defaultValue, required, onValueChange, className, ...props
}: RadioGroupProps) {
  return (
    <fieldset data-fjord-material={material} {...props} className={cx('fj-radios', className)}>
      <legend>{label}</legend>
      {options.map(option => (
        <label className="fj-choice" key={option.value}>
          <input
            type="radio"
            name={name}
            value={option.value}
            required={required}
            disabled={option.disabled}
            checked={value === undefined ? undefined : value === option.value}
            defaultChecked={value === undefined ? defaultValue === option.value : undefined}
            onChange={() => onValueChange?.(option.value)}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

type Named = { label: string };
export type IconButtonProps = Named & MaterialProps & ComponentPropsWithRef<'button'> & {
  variant?: 'primary' | 'secondary';
};
export function IconButton({ material, label, variant = 'secondary', type = 'button', className, ...props }: IconButtonProps) {
  return <button data-fjord-material={material} {...props} type={type} aria-label={label} data-variant={variant}
    className={cx('fj-button fj-icon-button', className)} />;
}

export function ButtonGroup({ material, label, className, ...props }: Named & MaterialProps & ComponentPropsWithRef<'div'>) {
  return <div data-fjord-material={material} {...props} role="group" aria-label={label} className={cx('fj-button-group', className)} />;
}

type IndicatorProps = Omit<ComponentPropsWithRef<'span'>, 'children'>;
export function Spinner({ label = 'Loading', className, ...props }: IndicatorProps & { label?: string }) {
  return (
    <span {...props} role="status" className={cx('fj-spinner', className)}>
      <span className="fj-spinner-text">{label}</span>
    </span>
  );
}

export function Skeleton({ className, ...props }: IndicatorProps) {
  return <span {...props} aria-hidden="true" className={cx('fj-skeleton', className)} />;
}

export function Progress({ label, max = 100, className, ...props }: Named & ComponentPropsWithRef<'progress'>) {
  return <progress {...props} max={max} aria-label={label} className={cx('fj-progress', className)} />;
}

type Tone = MaterialProps & { tone?: 'neutral' | 'success' | 'danger' };
export function Badge({ material, tone = 'neutral', className, ...props }: Tone & ComponentPropsWithRef<'span'>) {
  return <span {...props} data-fjord-material={material} data-tone={tone} className={cx('fj-badge', className)} />;
}

export function Alert({ material, tone = 'neutral', className, ...props }: Tone & ComponentPropsWithRef<'div'>) {
  return <div role={tone === 'danger' ? 'alert' : 'status'} {...props}
    data-fjord-material={material} data-tone={tone} className={cx('fj-alert', className)} />;
}

export type AvatarProps = IndicatorProps & { name: string; src?: string };
export function Avatar({ name, src, className, ...props }: AvatarProps) {
  const [failed, setFailed] = useState<string>();
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('');
  return (
    <span {...props} className={cx('fj-avatar', className)} role="img" aria-label={name}>
      {src && failed !== src
        ? <img src={src} alt="" onError={() => setFailed(src)} />
        : initials.toUpperCase()}
    </span>
  );
}

export function Separator({ orientation = 'horizontal', className, ...props }:
  IndicatorProps & { orientation?: 'horizontal' | 'vertical' }) {
  return <span {...props} role="separator" aria-orientation={orientation}
    className={cx('fj-separator', className)} />;
}
