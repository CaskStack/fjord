import { releaseOrbAudio } from './audio.js'
export { bindOrbAudio, type OrbAudioOptions } from './audio.js'
import { mountDots } from './dots.js';
export type OrbAppearance = 'dots' | 'aurora' | 'glacier' | 'plasma' | 'nebula';
export type OrbState = 'working' | 'solving' | 'connecting' | 'weaving' | 'breathing' | 'shaping' | 'idle' | 'thinking' | 'searching' | 'composing' | 'listening' | 'speaking' | 'success' | 'error';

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
  let dots: ReturnType<typeof mountDots>;
  let destroyed = false;

  function update(next: OrbOptions) {
    if (destroyed) return;
    const diameter = next.size ?? size;
    if (!Number.isFinite(diameter) || diameter <= 0) {
      throw new RangeError('Orb size must be a positive, finite number.');
    }
    const changed = diameter !== size || (next.state !== undefined && next.state !== state);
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
    if (element.dataset.appearance === 'dots' && state !== 'success' && state !== 'error') {
      if (!dots) dots = mountDots(element);
      else if (changed) dots.refresh();
    } else {
      dots?.destroy();
      dots = undefined;
    }
    const message = label?.trim() || labels[state];
    if (status.textContent !== message) status.textContent = message;
  }

  function destroy() {
    releaseOrbAudio(element);
    dots?.destroy();
    destroyed = true;
    element.remove();
  }

  host.append(element);
  try { update(options); } catch (error) { destroy(); throw error; }
  return { element, update, destroy };
}

export { mountWebGLOrb } from './webgl.js'
export { mountAmbient, type AmbientShader, type AmbientStatus, type AmbientOptions, type AmbientHandle } from './ambient.js'
