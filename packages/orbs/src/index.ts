export type OrbAppearance = 'aurora' | 'glacier' | 'plasma';
export type OrbState = 'idle' | 'thinking' | 'searching' | 'composing' | 'listening' | 'speaking' | 'success' | 'error';

export interface OrbOptions {
  state?: OrbState;
  /** Normalized voice level, from silence (0) to peak (1). */
  amplitude?: number;
  appearance?: OrbAppearance;
  /** Diameter in CSS pixels. */
  size?: number;
  /** Use null to restore automatic labels after a custom label. */
  label?: string | null;
}

const labels: Record<OrbState, string> = {
  idle: 'Ready',
  thinking: 'Thinking',
  searching: 'Searching',
  composing: 'Composing',
  listening: 'Listening',
  speaking: 'Speaking',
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
  const wave = host.ownerDocument.createElement('span');
  wave.className = 'fj-wave';
  wave.setAttribute('aria-hidden', 'true');
  element.append(wave, status);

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

    if (next.amplitude !== undefined) {
      const level = Number.isFinite(next.amplitude) ? Math.min(1, Math.max(0, next.amplitude)) : 0;
      element.style.setProperty('--fj-amplitude', String(level));
    }
    if (element.dataset.state !== state) element.dataset.state = state;
    if (next.appearance !== undefined) element.dataset.appearance = next.appearance;
    if (next.size !== undefined || !element.style.getPropertyValue('--fj-orb-size')) element.style.setProperty('--fj-orb-size', size + 'px');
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

export { mountWebGLOrb } from './webgl.js'
