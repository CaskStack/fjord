import { pressure } from './pressure.js';
import { corners, edgeWidth, optics, watchOptics } from './optics.js';
export interface GlassOptions {
  /** Move the highlight with the pointer when reduced motion is off. */
  motion?: boolean;
  /** Specular light intensity, from zero to one. */
  highlight?: number;
}

const vertex = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D scene;
uniform vec2 size;
uniform vec2 light;
uniform float intensity;
uniform float strength;
uniform float ior;
uniform float spreadRatio;
uniform vec4 region;
uniform bool aligned;
uniform vec4 radii;
uniform vec2 shoulder;

void main() {
  // Rounded rectangle bevel, measured in units of the shorter edge.
  vec2 shape = size / min(size.x, size.y);
  vec2 p = (uv - .5) * shape;

  vec2 pair = p.y > 0. ? radii.xy : radii.zw;
  float radius = p.x > 0. ? pair.y : pair.x;
  vec2 d = abs(p) - .5 * shape + radius;
  vec2 corner = max(d, 0.0);
  float distanceInside = max(radius - length(corner) - min(max(d.x,d.y),0.0), 0.0);
  vec2 outward = sign(p) * (length(corner) > .0001 ? normalize(corner) :
    (d.x > d.y ? vec2(1,0) : vec2(0,1)));
  // Same circular shoulder and optical path as the SVG displacement map.
  float t = min(1.,distanceInside/shoulder.x);
  float q = (1.-t*t)*(1.-t*t);
  vec3 normal = vec3(outward*q,sqrt(1.0-q*q));
  vec3 ray = refract(vec3(0,0,-1),normal,1.0/ior);
  vec2 image = vec2(textureSize(scene, 0)) * region.zw;
  vec2 ratio = size / image;
  vec2 fit = aligned ? vec2(1.0) : ratio / max(ratio.x, ratio.y);
  vec2 bend = strength * shoulder.y * (.43 + .57*normal.z) * ray.xy / max(.001,-ray.z);
  vec2 center = .5 + (p + bend) / shape * fit;
  vec2 coord = region.xy + center * region.zw;
  vec2 spread = spreadRatio * bend * fit * region.zw / shape;
  vec4 base = texture(scene,coord);
  base.r = texture(scene,coord + spread).r;
  base.b = texture(scene,coord - spread).b;

  vec2 key = normalize(vec2(-.24,.88) + light * .72);
  float facing = dot(outward,key);
  float rim = 1.0-smoothstep(.0,.06,t);
  float reflection = pow(abs(facing),5.0);
  float inner = exp(-pow(abs(t-.19)*13.,2.0));
  float caustic = exp(-pow(abs(t-.32)*11.,2.0));
  float specular = pow(max(0.0,dot(normal,normalize(vec3(key,.62)))),22.0);
  float r = (ior-1.)/(ior+1.);
  float fresnel = r*r + (1.-r*r)*pow(1.-normal.z,5.);
  float shine = reflection*(1.4*fresnel+.6*rim)+specular*.85+caustic*.46*max(-facing,.0);
  vec3 glass = base.rgb * (1.0-intensity*inner*.48);
  color = vec4(mix(glass,vec3(1.0),clamp(shine*intensity,0.0,1.0)),base.a);
}`;

/**
 * Refract a snapshot of a painted canvas. Give the output CSS dimensions
 * and a CSS fallback underneath it. No DOM pixels are captured.
 */
export function mountGlass(canvas: HTMLCanvasElement, source: HTMLCanvasElement,
  options: GlassOptions = {}) {
  return manage(canvas, () => renderGlass(canvas, source, options));
}

function manage(element: HTMLElement, mount: () => ReturnType<typeof renderGlass>) {
  const view = element.ownerDocument.defaultView;
  const contrast = view?.matchMedia?.('(forced-colors: active), (prefers-contrast: more), (prefers-reduced-transparency: reduce)');
  let lens: ReturnType<typeof renderGlass> | undefined;
  let disposed = false;
  const stop = view?.MutationObserver ? watchOptics(element, update) : () => {};
  function destroy() {
    if (disposed) return;
    disposed = true;
    stop();
    contrast?.removeEventListener('change', update);
    lens?.destroy();
    if (hosts.get(element) === destroy) hosts.delete(element);
  }
  function update() {
    if (disposed) return;
    if (!contrast) return destroy();
    if (contrast.matches || optics(element).solid) {
      lens?.destroy();
      lens = undefined;
    } else if (lens) {
      lens.resize();
    } else {
      lens = mount();
      if (!lens.active) destroy();
    }
  }
  contrast?.addEventListener('change', update);
  update();
  if (!disposed && !(element instanceof view!.HTMLCanvasElement)) hosts.set(element, destroy);
  return {
    get active() { return lens?.active ?? false; },
    refresh() { if (!disposed) lens?.refresh(); },
    destroy,
  };
}

function renderGlass(canvas: HTMLCanvasElement, source: HTMLCanvasElement,
  { motion = true, highlight }: GlassOptions, host?: HTMLElement, detach?: () => void) {
  let active = false;
  let disposed = false;
  const cleanup: Array<() => void> = [];
  function destroy() {
    if (disposed) return;
    disposed = true;
    active = false;
    for (const remove of cleanup.reverse()) remove();
    detach?.();
  }
  let refresh = () => {};
  let resize = () => {};
  const handle = { resize: () => { if (active) resize(); }, get active() { return active; }, refresh: () => { if (active) refresh(); }, destroy };
  const view = canvas.ownerDocument.defaultView;
  if (!view?.matchMedia || !view.ResizeObserver || source === canvas || !source.width || !source.height) return handle;

  try {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false });
    if (!gl) return handle;
    // An injected control canvas is private and will never be reused.
    if (host) cleanup.push(() => {
      if (!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
    });
    const program = gl.createProgram();
    if (!program) return handle;
    cleanup.push(() => gl.deleteProgram(program));
    for (const [kind, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(kind);
      if (!shader) throw new Error('No shader available');
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Glass shader unavailable');
    gl.useProgram(program);
    const texture = gl.createTexture();
    if (!texture) throw new Error('No texture available');
    cleanup.push(() => gl.deleteTexture(texture));
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    function upload() {
      if (!gl || !source.width || !source.height) throw new Error('Empty source');
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      if (gl.getError() !== gl.NO_ERROR) throw new Error('Cannot upload glass source');
    }
    upload();
    const region = gl.getUniformLocation(program, 'region');
    const aligned = gl.getUniformLocation(program, 'aligned');
    const radii = gl.getUniformLocation(program, 'radii');
    const shoulder = gl.getUniformLocation(program, 'shoulder');
    gl.uniform4f(region, 0, 0, 1, 1);
    gl.uniform4f(radii,.135,.135,.135,.135);

    const size = gl.getUniformLocation(program, 'size');
    const light = gl.getUniformLocation(program, 'light');
    const intensity = gl.getUniformLocation(program, 'intensity');
    const ior = gl.getUniformLocation(program, 'ior');
    const strength = gl.getUniformLocation(program, 'strength');
    const spreadRatio = gl.getUniformLocation(program, 'spreadRatio');
    let track = false, resting = 1, lightX = -.75, lightY = .85;
    if (motion && host?.matches('button:not(.fj-liquid)')) {
      cleanup.push(pressure(host, 'button', amount => {
        if (disposed) return;
        gl.uniform1f(strength, resting*amount);
        draw();
      }));
    }
    const reduced = view.matchMedia('(prefers-reduced-motion: reduce)');
    function draw() {
      if (disposed || !gl) return;
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform2f(size, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform2f(light, lightX, lightY);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    resize = () => {
      if (disposed) return;
      const material = optics(host ?? canvas);
      track = material.motion;
      if (!track) { lightX = -.75; lightY = .85; }
      gl.uniform1f(intensity, Math.max(0, Math.min(1, highlight ?? material.highlight)));
      gl.uniform1f(ior, material.index);
      resting = material.refraction * material.depth;
      gl.uniform1f(strength, resting);
      const { clientWidth: w, clientHeight: h } = canvas;
      // Detached canvases still have a drawable backing store.
      const short = Math.max(1,Math.min(w || canvas.width,h || canvas.height));
      const edge = edgeWidth(short,material.bevel);
      gl.uniform2f(shoulder,edge/short,Math.min(38,1.875*edge)/short);
      // A larger lens needs less angular separation to get the same
      // apparent fringe. Keep the original shader for unconfigured apps.
      gl.uniform1f(spreadRatio, material.dispersion < 0 ? .048 :
        material.dispersion * Math.min(.16, 5 / short));
      if (w && h && gl) {
        if (host && view) {
          const target = canvas.getBoundingClientRect();
          const scene = source.getBoundingClientRect();
          // Texture coordinates grow upwards because uploads flip Y.
          if (scene.width && scene.height && target.width && target.height) {
            gl.uniform1i(aligned, 1);
            gl.uniform4f(region, (target.left - scene.left) / scene.width,
              (scene.bottom - target.bottom) / scene.height,
              target.width / scene.width, target.height / scene.height);
          } else {
            gl.uniform1i(aligned, 0);
            gl.uniform4f(region, 0, 0, 1, 1);
          }
          gl.uniform4fv(radii,corners(view.getComputedStyle(host),short).map(r=>r/short));
        }
        // Limit supersampling to one megapixel while retaining native CSS resolution.
        const scale = Math.min(view?.devicePixelRatio || 1, 2, 4096 / Math.max(w, h),
          Math.max(1, 1024 / Math.sqrt(w*h)));
        const width = Math.max(1, Math.floor(w * scale));
        const height = Math.max(1, Math.floor(h * scale));
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
      }
      draw();
    }
    refresh = () => {
      try { upload(); resize(); } catch { destroy(); }
    };
    // Pointer samples can arrive faster than the display refreshes.
    let frame = 0, x = 0, y = 0;
    const cancel = () => { view.cancelAnimationFrame(frame); frame = 0; };
    const reset = () => { cancel(); lightX = -.75; lightY = .85; draw(); };
    const pointerTarget = host ?? canvas;
    function point(event: PointerEvent) {
      if (reduced.matches || !track) return;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = view!.requestAnimationFrame(illuminate);
    }
    function illuminate() {
      frame = 0;
      if (disposed || reduced.matches || !track) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      lightX = 2 * (x - rect.left) / rect.width - 1;
      lightY = 1 - 2 * (y - rect.top) / rect.height;
      draw();
    }
    if (motion) {
      pointerTarget.addEventListener('pointermove', point);
      pointerTarget.addEventListener('pointerleave', reset);
      pointerTarget.addEventListener('pointercancel', reset);
      reduced.addEventListener('change', reset);
      cleanup.push(() => {
        pointerTarget.removeEventListener('pointermove', point);
        cancel();
        pointerTarget.removeEventListener('pointerleave', reset);
        pointerTarget.removeEventListener('pointercancel', reset);
        reduced.removeEventListener('change', reset);
      });
    }
    const observer = new view.ResizeObserver(resize);
    observer.observe(canvas);
    if (host) {
      observer.observe(source);
      view.addEventListener('resize', resize);
      cleanup.push(() => view.removeEventListener('resize', resize));
    }
    canvas.addEventListener('webglcontextlost', destroy);
    cleanup.push(() => {
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', destroy);
      gl.clear(gl.COLOR_BUFFER_BIT);
    });
    resize();
    active = true;
  } catch {
    // Unsupported devices, blocked contexts, and tainted input use CSS.
    destroy();
  }
  return handle;
}

export { mountLiquidGlass, observeLiquidGlass } from './liquid.js';

const hosts = new WeakMap<HTMLElement, () => void>();

/**
 * Refract a supplied canvas behind the text of one button or input wrapper.
 * Keep the native control as the only interactive element. Remounting on
 * the same host replaces the prior lens.
 */
export function mountGlassControl(host: HTMLElement, source: HTMLCanvasElement,
  options: GlassOptions = {}) {
  hosts.get(host)?.();
  const view = host.ownerDocument.defaultView;
  if (!view || host === source || host.matches('input,select,textarea,canvas,img,video')) {
    return { active:false, refresh() {}, destroy() {} };
  }
  return manage(host, () => mountLayer(host, source, options));
}

function mountLayer(host: HTMLElement, source: HTMLCanvasElement, options: GlassOptions) {
  const view = host.ownerDocument.defaultView!;
  const layer = host.ownerDocument.createElement('canvas');
  layer.setAttribute('aria-hidden', 'true');
  layer.className = 'fj-glass-refraction';
  layer.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none;z-index:-1;opacity:var(--fj-refraction-opacity,.72)';
  const oldPosition = host.style.position;
  const oldIsolation = host.style.isolation;
  const position = view.getComputedStyle(host).position === 'static';
  if (position) host.style.position = 'relative';
  host.style.isolation = 'isolate';
  host.prepend(layer);
  function detach() {
    layer.remove();
    if (position && host.style.position === 'relative') host.style.position = oldPosition;
    if (host.style.isolation === 'isolate') host.style.isolation = oldIsolation;
  }
  return renderGlass(layer, source, options, host, detach);
}
export { observeHighlights } from './highlights.js';
