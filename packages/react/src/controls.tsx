import { useId, useState, type ComponentPropsWithRef, type ReactNode } from 'react';

function cx(base: string, extra?: string) {
  return extra ? base + ' ' + extra : base;
}

export function Field({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} className={cx('fj-field', className)} />;
}

export function Label({ className, ...props }: ComponentPropsWithRef<'label'>) {
  return <label {...props} className={cx('fj-label', className)} />;
}

type FieldInfo = {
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
  const { label, description, error, ...input } = props;
  const control = useControl(props);
  return (
    <FieldFrame id={control.id} label={label} description={description} error={error}>
      <textarea rows={4} {...input} {...control} />
    </FieldFrame>
  );
}

export type SelectProps = FieldInfo & ComponentPropsWithRef<'select'>;
export function Select(props: SelectProps) {
  const { label, description, error, ...input } = props;
  const control = useControl(props);
  return (
    <FieldFrame id={control.id} label={label} description={description} error={error}>
      <select {...input} {...control} />
    </FieldFrame>
  );
}

export type CheckboxProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'children' | 'role'> & {
  label: ReactNode;
};

export function Checkbox({ label, ...props }: CheckboxProps) {
  return (
    <label className="fj-choice">
      <input {...props} type="checkbox" />
      {label}
    </label>
  );
}

export function Switch({ label, ...props }: CheckboxProps) {
  return (
    <label className="fj-choice">
      <input {...props} type="checkbox" role="switch" />
      {label}
    </label>
  );
}

export type RadioGroupProps = Omit<ComponentPropsWithRef<'fieldset'>, 'children' | 'name' | 'defaultValue'> & {
  name: string;
  label: ReactNode;
  options: readonly { label: ReactNode; value: string; disabled?: boolean }[];
  value?: string;
  defaultValue?: string;
  required?: boolean;
  onValueChange?: (value: string) => void;
};

export function RadioGroup({
  label, name, options, value, defaultValue, required, onValueChange, className, ...props
}: RadioGroupProps) {
  return (
    <fieldset {...props} className={cx('fj-radios', className)}>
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
export type IconButtonProps = Named & ComponentPropsWithRef<'button'> & {
  variant?: 'primary' | 'secondary';
};
export function IconButton({ label, variant = 'secondary', type = 'button', className, ...props }: IconButtonProps) {
  return <button {...props} type={type} aria-label={label} data-variant={variant}
    className={cx('fj-button fj-icon-button', className)} />;
}

export function ButtonGroup({ label, className, ...props }: Named & ComponentPropsWithRef<'div'>) {
  return <div {...props} role="group" aria-label={label} className={cx('fj-button-group', className)} />;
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

type Tone = { tone?: 'neutral' | 'success' | 'danger' };
export function Badge({ tone = 'neutral', className, ...props }: Tone & ComponentPropsWithRef<'span'>) {
  return <span {...props} data-tone={tone} className={cx('fj-badge', className)} />;
}

export function Alert({ tone = 'neutral', className, ...props }: Tone & ComponentPropsWithRef<'div'>) {
  return <div role={tone === 'danger' ? 'alert' : 'status'} {...props}
    data-tone={tone} className={cx('fj-alert', className)} />;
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
