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
uniform vec4 region;
uniform bool aligned;
uniform float radius;

void main() {
  // Rounded rectangle bevel, measured in units of the shorter edge.
  vec2 shape = size / min(size.x, size.y);
  vec2 p = (uv - .5) * shape;

  vec2 corner = max(abs(p) - .5 * shape + radius, 0.0);
  float distanceInside = max(radius - length(corner), 0.0);
  vec2 outward = sign(p) * corner / max(length(corner), .0001);
  // A shallow crown meets a steep rolled rim. Use the surface normal
  // for both refraction and the two opposing bands of reflected light.
  float bevel = 1.0 - smoothstep(0.0, min(radius, .32), distanceInside);
  vec3 normal = normalize(vec3(outward * bevel * 2.8, 1.0));
  vec3 ray = refract(vec3(0,0,-1),normal,1.0/1.49);
  vec2 image = vec2(textureSize(scene, 0)) * region.zw;
  vec2 ratio = size / image;
  vec2 fit = aligned ? vec2(1.0) : ratio / max(ratio.x, ratio.y);
  vec2 bend = .39 * ray.xy / -ray.z;
  vec2 center = .5 + (p * .965 + bend) / shape * fit;
  vec2 coord = region.xy + center * region.zw;
  vec2 spread = .048 * bend * fit * region.zw / shape;
  vec4 base = texture(scene,coord);
  base.r = texture(scene,coord + spread).r;
  base.b = texture(scene,coord - spread).b;

  vec2 key = normalize(vec2(-.66,.77) + light * .52);
  float facing = dot(outward,key);
  float rim = 1.0-smoothstep(.0,.034,distanceInside);
  float reflection = pow(abs(facing),3.0);
  float inner = exp(-pow(abs(distanceInside-.085)*21.0,2.0));
  float caustic = exp(-pow(abs(distanceInside-.16)*15.0,2.0));
  float specular = pow(max(0.0,dot(normal,normalize(vec3(key,.62)))),22.0);
  float shine = rim*(.24+.81*reflection)+specular*.46+caustic*.21*max(-facing,.0);
  vec3 glass = base.rgb * (1.0-intensity*inner*.24);
  color = vec4(mix(glass,vec3(1.0),clamp(shine*intensity,0.0,1.0)),base.a);
}`;

/**
 * Refract a snapshot of a painted canvas. Give the output CSS dimensions
 * and a CSS fallback underneath it. No DOM pixels are captured.
 */
export function mountGlass(canvas: HTMLCanvasElement, source: HTMLCanvasElement,
  options: GlassOptions = {}) {
  return renderGlass(canvas, source, options);
}

function renderGlass(canvas: HTMLCanvasElement, source: HTMLCanvasElement,
  { motion = true, highlight = .8 }: GlassOptions, host?: HTMLElement, detach?: () => void) {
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
  const handle = { get active() { return active; }, refresh: () => { if (active) refresh(); }, destroy };
  const view = canvas.ownerDocument.defaultView;
  if (!view?.matchMedia || !view.ResizeObserver || source === canvas || !source.width || !source.height) return handle;
  const contrast = view.matchMedia('(forced-colors: active), (prefers-contrast: more), (prefers-reduced-transparency: reduce)');
  if (contrast.matches) return handle;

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
    const radius = gl.getUniformLocation(program, 'radius');
    gl.uniform4f(region, 0, 0, 1, 1);
    gl.uniform1f(radius, .135);

    const size = gl.getUniformLocation(program, 'size');
    const light = gl.getUniformLocation(program, 'light');
    gl.uniform1f(gl.getUniformLocation(program, 'intensity'), Math.max(0, Math.min(1, highlight)));
    const reduced = view.matchMedia('(prefers-reduced-motion: reduce)');
    function draw(x = -.75, y = .85) {
      if (disposed || !gl) return;
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform2f(size, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform2f(light, x, y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function resize() {
      if (disposed) return;
      const { clientWidth: w, clientHeight: h } = canvas;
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
          const rounding = view.getComputedStyle(host).borderTopLeftRadius;
          const ratio = rounding.endsWith('%') ? parseFloat(rounding) / 100 : parseFloat(rounding) / Math.min(w,h);
          gl.uniform1f(radius, Math.min(.5, Math.max(.135, ratio || 0)));
        }
        const scale = Math.min(view?.devicePixelRatio || 1, 2, 4096 / Math.max(w, h));
        const width = Math.max(1, Math.round(w * scale));
        const height = Math.max(1, Math.round(h * scale));
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
      }
      draw();
    }
    refresh = () => {
      try { upload(); resize(); } catch { destroy(); }
    };
    const reset = () => draw();
    const pointerTarget = host ?? canvas;
    function point(event: PointerEvent) {
      if (reduced.matches) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      draw(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
    }
    if (motion) {
      pointerTarget.addEventListener('pointermove', point);
      pointerTarget.addEventListener('pointerleave', reset);
      reduced.addEventListener('change', reset);
      cleanup.push(() => {
        pointerTarget.removeEventListener('pointermove', point);
        pointerTarget.removeEventListener('pointerleave', reset);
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
    contrast.addEventListener('change', destroy);
    cleanup.push(() => {
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', destroy);
      contrast.removeEventListener('change', destroy);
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
    hosts.delete(host);
  }
  const lens = renderGlass(layer, source, options, host, detach);
  if (lens.active) hosts.set(host, lens.destroy);
  else lens.destroy();
  return lens;
}
