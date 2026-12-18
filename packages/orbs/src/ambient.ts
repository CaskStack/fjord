import { linkProgram } from './webgl.js';

export type AmbientShader = 'mesh' | 'grain' | 'fluted';
export type AmbientStatus = 'running' | 'paused' | 'static' | 'fallback';

export interface AmbientOptions {
  /** mesh drifts soft colour fields, grain animates film grain over the gradient, fluted bends the gradient through vertical glass ridges. */
  shader?: AmbientShader;
  /** Three to five CSS colours. The first is the deepest. */
  colors?: string[];
  /** Drift rate. 1 is the default and 0 holds a still frame. */
  speed?: number;
  /** Upper bound for the device pixel ratio of the canvas. Defaults to 1.5. */
  maxPixelRatio?: number;
}

export interface AmbientHandle {
  /** True while a WebGL2 canvas draws the background. */
  readonly active: boolean;
  readonly status: AmbientStatus;
  /** Frames drawn so far. Useful to confirm that drawing pauses. */
  readonly frames: number;
  update(options: AmbientOptions): void;
  /** Draw one frame at once, for example before reading pixels. */
  redraw(): void;
  destroy(): void;
}

export const ambientColors = ['#0a1339', '#304694', '#2ce0ce', '#8456ff', '#caeffa'];
const shaders: AmbientShader[] = ['mesh', 'grain', 'fluted'];

const fragment = `#version 300 es
precision highp float;
out vec4 color;
uniform float time, ridges;
uniform vec2 size;
uniform vec3 palette[5];
uniform int count, kind;

float hash(vec2 q) {
  q = fract(q * vec2(.1031, .1103));
  q += dot(q, q.yx + 33.33);
  return fract((q.x + q.y) * q.x);
}

// Each colour orbits on its own slow path. Inverse distance weights keep
// every colour present and the seams soft.
vec3 field(vec2 uv, float t) {
  float aspect = size.x / max(size.y, 1.);
  vec2 warp = uv + .07 * vec2(sin(uv.y * 3.1 + t * .23), cos(uv.x * 2.7 - t * .19));
  vec3 sum = vec3(0.);
  float total = 0.;
  for (int i = 0; i < 5; ++i) {
    if (i >= count) break;
    float k = float(i);
    vec2 center = .5 + vec2(.36 * sin(t * (.11 + .023 * k) + k * 2.39), .34 * cos(t * (.093 + .017 * k) + k * 1.71));
    vec2 offset = (warp - center) * vec2(aspect, 1.);
    float weight = 1. / pow(dot(offset, offset) + .035, 1.6);
    if (i == 0) weight *= 1.6;
    sum += palette[i] * weight;
    total += weight;
  }
  return sum / total;
}

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  float dither = (hash(gl_FragCoord.xy) - .5) / 255.;
  if (kind == 1) {
    // Grain only. The element's gradient shows through.
    float frameSeed = floor(time * 18.);
    float n = hash(gl_FragCoord.xy + frameSeed * vec2(37.1, 91.7));
    float alpha = .16 * abs(n - .5) * 2.;
    color = vec4(vec3(step(.5, n)) * alpha, alpha);
    return;
  }
  if (kind == 2) {
    float x = uv.x * ridges;
    float f = fract(x) - .5;
    // Each flute mirrors and widens what lies behind it, with a slight split per channel.
    float lens = (floor(x) + .5 - 1.7 * f) / ridges;
    float spread = .18 / ridges;
    float t = time * .6;
    vec3 rgb = vec3(
      field(vec2(lens - spread * f, uv.y), t).r,
      field(vec2(lens, uv.y), t).g,
      field(vec2(lens + spread * f, uv.y), t).b);
    float ridge = 1. - 2. * abs(f);
    rgb += .1 * pow(ridge, 7.) - .1 * smoothstep(.36, .5, abs(f)) * step(0., f);
    color = vec4(rgb + dither, 1.);
    return;
  }
  color = vec4(field(uv, time) + dither, 1.);
}`;

function clean(options: AmbientOptions, previous?: Required<AmbientOptions>): Required<AmbientOptions> {
  const shader = shaders.includes(options.shader as AmbientShader) ? options.shader! : previous?.shader ?? 'mesh';
  const given = (options.colors ?? previous?.colors ?? ambientColors).filter(c => typeof c === 'string' && c.trim()).slice(0, 5);
  const colors = given.length ? given : ambientColors;
  while (colors.length < 3) colors.push(colors[colors.length - 1]);
  const speed = options.speed ?? previous?.speed ?? 1;
  const ratio = options.maxPixelRatio ?? previous?.maxPixelRatio ?? 1.5;
  return {
    shader,
    colors,
    speed: Number.isFinite(speed) ? Math.max(0, Math.min(4, speed)) : 1,
    maxPixelRatio: Number.isFinite(ratio) && ratio > 0 ? Math.min(ratio, 3) : 1.5,
  };
}

/** Paint an ambient shader into an element that sits behind content.
 * The element always receives a CSS gradient made from the same colours, so it
 * stays decorated without WebGL2, under forced colours and in the contrast preset. */
export function mountAmbient(element: HTMLElement, options: AmbientOptions = {}): AmbientHandle {
  const doc = element.ownerDocument;
  const view = doc.defaultView;
  const cleanups: (() => void)[] = [];
  let settings = clean(options);
  let status: AmbientStatus = 'fallback';
  let frames = 0;
  let frame = 0;
  let gl: WebGL2RenderingContext | null = null;
  let render = () => {};
  let refresh = (_changed = false) => {};
  let destroyed = false;
  // Inline colours the host carried before mounting come back on destroy.
  const names = [1, 2, 3, 4, 5].map(n => '--fj-ambient-' + n);
  const before = names.map(name => [element.style.getPropertyValue(name), element.style.getPropertyPriority(name)]);
  const shaderBefore = element.dataset.shader;

  const paint = () => {
    element.dataset.shader = settings.shader;
    settings.colors.forEach((value, i) => element.style.setProperty('--fj-ambient-' + (i + 1), value));
    for (let i = settings.colors.length; i < 5; i++) element.style.setProperty('--fj-ambient-' + (i + 1), settings.colors[i % settings.colors.length]);
  };
  const mark = (next: AmbientStatus) => {
    status = next;
    element.dataset.ambient = next;
  };
  function teardown() {
    if (frame) view?.cancelAnimationFrame(frame);
    frame = 0;
    while (cleanups.length) cleanups.pop()?.();
    gl = null;
    if (!destroyed) mark('fallback');
  }
  const handle: AmbientHandle = {
    get active() { return !!gl; },
    get status() { return status; },
    get frames() { return frames; },
    update(next) {
      if (destroyed) return;
      settings = clean(next, settings);
      paint();
      refresh(true);
    },
    redraw() { render(); },
    destroy() {
      destroyed = true;
      teardown();
      delete element.dataset.ambient;
      if (shaderBefore === undefined) delete element.dataset.shader;
      else element.dataset.shader = shaderBefore;
      names.forEach((name, i) => {
        const [value, priority] = before[i];
        if (value) element.style.setProperty(name, value, priority);
        else element.style.removeProperty(name);
      });
    },
  };
  paint();
  mark('fallback');
  if (!view?.matchMedia || !view.IntersectionObserver || !view.ResizeObserver || !view.MutationObserver) return handle;

  const canvas = doc.createElement('canvas');
  try {
    gl = canvas.getContext('webgl2', { depth: false, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) return handle;
    const context = gl;
    cleanups.push(() => context.getExtension('WEBGL_lose_context')?.loseContext());
    const program = linkProgram(context, fragment, cleanups);
    if (!program) throw new Error('Shader unavailable');
    const at = (name: string) => context.getUniformLocation(program, name);
    const uniforms = { time: at('time'), ridges: at('ridges'), size: at('size'), palette: at('palette'), count: at('count'), kind: at('kind') };

    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    element.prepend(canvas);
    cleanups.push(() => canvas.remove());

    const reduced = view.matchMedia('(prefers-reduced-motion: reduce)');
    const contrast = view.matchMedia('(forced-colors: active), (prefers-contrast: more), (prefers-reduced-transparency: reduce)');
    // Any ancestor, <html> included, can stop motion or ask for plain surfaces.
    const still = () => reduced.matches || settings.speed === 0 ||
      !!element.closest('[data-fjord-motion=none],[data-fjord-motion=reduced],[data-fjord-material=solid]');
    const plain = () => contrast.matches || !!element.closest('[data-fjord-preset=contrast]');

    // Resolve any CSS colour to sRGB bytes through a one pixel 2D canvas.
    const probe = doc.createElement('canvas').getContext('2d', { willReadFrequently: true });
    let paletteKey = '';
    const palette = new Float32Array(15);
    const loadPalette = () => {
      const key = settings.colors.join('|');
      if (key === paletteKey) return;
      paletteKey = key;
      settings.colors.forEach((value, i) => {
        let rgb = [0, 0, 0];
        if (probe) {
          probe.clearRect(0, 0, 1, 1);
          probe.fillStyle = ambientColors[i];
          probe.fillStyle = value;
          probe.fillRect(0, 0, 1, 1);
          rgb = [...probe.getImageData(0, 0, 1, 1).data.slice(0, 3)];
        }
        palette.set(rgb.map(v => v / 255), i * 3);
      });
      context.uniform3fv(uniforms.palette, palette);
      context.uniform1i(uniforms.count, settings.colors.length);
    };

    let visible = true;
    let previous = 0;
    // Start part way along the paths so the colours begin spread out.
    let elapsed = 40;
    // The smooth mesh renders at half resolution and is scaled up by the browser.
    const measure = () => {
      const ratio = Math.min(view.devicePixelRatio || 1, settings.maxPixelRatio) * (settings.shader === 'mesh' ? .5 : 1);
      return [element.clientWidth, element.clientHeight].map(side => Math.min(2048, Math.max(1, Math.round(side * ratio))));
    };
    render = () => {
      if (!gl || canvas.hidden) return;
      const [width, height] = measure();
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        context.viewport(0, 0, width, height);
      }
      loadPalette();
      context.uniform1f(uniforms.time, elapsed);
      context.uniform2f(uniforms.size, width, height);
      context.uniform1f(uniforms.ridges, Math.max(6, Math.round(element.clientWidth / 26)));
      context.uniform1i(uniforms.kind, shaders.indexOf(settings.shader));
      context.clearColor(0, 0, 0, 0);
      context.clear(context.COLOR_BUFFER_BIT);
      context.drawArrays(context.TRIANGLES, 0, 3);
      frames++;
    };
    const tick = (now: number) => {
      frame = view.requestAnimationFrame(tick);
      // About 30 frames a second is plenty for a slow background.
      if (previous && now - previous < 32) return;
      if (previous) elapsed += Math.min(80, now - previous) / 1000 * settings.speed;
      previous = now;
      render();
    };
    // A still frame is drawn again only when something it shows has changed.
    refresh = (changed = false) => {
      view.cancelAnimationFrame(frame);
      previous = 0;
      if (!gl) return;
      canvas.hidden = plain();
      if (canvas.hidden) return mark('fallback');
      if (still()) {
        const was = status;
        mark('static');
        if (changed || was !== 'static') render();
      } else if (!visible || doc.hidden) {
        mark('paused');
      } else {
        mark('running');
        render();
        frame = view.requestAnimationFrame(tick);
      }
    };

    const resize = new view.ResizeObserver(() => {
      const [width, height] = measure();
      if ((status === 'static' || status === 'running') && (canvas.width !== width || canvas.height !== height)) render();
    });
    const intersection = new view.IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      refresh();
    });
    const attributes = new view.MutationObserver(() => refresh());
    const lost = () => teardown();
    resize.observe(element);
    intersection.observe(element);
    attributes.observe(doc.documentElement, { subtree: true, attributeFilter: ['data-fjord-motion', 'data-fjord-material', 'data-fjord-preset'] });
    const recheck = () => refresh();
    doc.addEventListener('visibilitychange', recheck);
    reduced.addEventListener('change', recheck);
    contrast.addEventListener('change', recheck);
    canvas.addEventListener('webglcontextlost', lost);
    cleanups.push(() => {
      resize.disconnect();
      intersection.disconnect();
      attributes.disconnect();
      doc.removeEventListener('visibilitychange', recheck);
      reduced.removeEventListener('change', recheck);
      contrast.removeEventListener('change', recheck);
      canvas.removeEventListener('webglcontextlost', lost);
      render = refresh = () => {};
    });
    refresh();
  } catch {
    teardown();
  }
  return handle;
}
