export type OrbAppearance = 'aurora' | 'glacier' | 'plasma';
export type OrbState = 'idle' | 'thinking' | 'success' | 'error';

export interface OrbOptions {
  state?: OrbState;
  appearance?: OrbAppearance;
  /** Diameter in CSS pixels. */
  size?: number;
  /** Use null to restore automatic labels after a custom label. */
  label?: string | null;
}

const labels: Record<OrbState, string> = {
  idle: 'Ready',
  thinking: 'Thinking',
  success: 'Completed',
  error: 'Something went wrong',
};

/** Mount an orb without replacing any existing content in the host. */
export function mountOrb(host: HTMLElement, options: OrbOptions = {}) {
  const element = host.ownerDocument.createElement('span');
  element.className = 'fj-orb';
  element.setAttribute('role', 'status');
  element.setAttribute('aria-atomic', 'true');

  const status = host.ownerDocument.createElement('span');
  status.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
  element.append(status);

  let state: OrbState = 'idle';
  let size = 64;
  let label: string | null = null;
  let destroyed = false;

  function update(next: OrbOptions) {
    if (destroyed) return;
    const diameter = next.size ?? size;
    if (!Number.isFinite(diameter) || diameter <= 0) {
      throw new RangeError('Orb size must be a positive, finite number.');
    }
    state = next.state ?? state;
    size = diameter;
    if (next.label !== undefined) label = next.label;

    element.dataset.state = state;
    if (next.appearance !== undefined) element.dataset.appearance = next.appearance;
    element.style.setProperty('--fj-orb-size', size + 'px');
    const message = label?.trim() || labels[state];
    if (status.textContent !== message) status.textContent = message;
  }

  function destroy() {
    destroyed = true;
    element.remove();
  }

  update(options);
  host.append(element);
  return { element, update, destroy };
}
