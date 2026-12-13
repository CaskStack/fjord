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

void main() {
  // Rounded rectangle bevel, measured in units of the shorter edge.
  vec2 shape = size / min(size.x, size.y);
  vec2 p = (uv - .5) * shape;
  const float radius = .135;
  vec2 corner = max(abs(p) - .5 * shape + radius, 0.0);
  float distanceInside = max(radius - length(corner), 0.0);
  vec2 outward = sign(p) * corner / max(length(corner), .0001);
  float slope = 1.0 - smoothstep(.0, radius, distanceInside);
  vec3 normal = normalize(vec3(outward * slope * 1.9, 1.0));

  // Bend the incident ray at the air/glass interface and intersect the
  // texture plane. Center crop like object-fit: cover.
  vec3 ray = refract(vec3(0, 0, -1), normal, 1.0 / 1.5);
  vec2 image = vec2(textureSize(scene, 0));
  vec2 ratio = size / image;
  vec2 fit = ratio / max(ratio.x, ratio.y);
  vec2 sampleUV = .5 + (p + .15 * ray.xy / -ray.z) / shape * fit;
  vec4 base = texture(scene, sampleUV);

  vec3 halfVector = normalize(vec3(light, 1.0));
  float shine = pow(max(dot(normal, halfVector), 0.0), 14.0);
  float rim = 1.0 - smoothstep(0.0, .012, distanceInside);
  float gleam = intensity * (.65 * shine + .42 * rim);
  color = vec4(mix(base.rgb, vec3(1.0), min(1.0, gleam)), base.a);
}`;

/**
 * Refract a snapshot of a painted canvas. Give the output CSS dimensions
 * and a CSS fallback underneath it. No DOM pixels are captured.
 */
export function mountGlass(canvas: HTMLCanvasElement, source: HTMLCanvasElement,
  { motion = true, highlight = .8 }: GlassOptions = {}) {
  let active = false;
  let disposed = false;
  const cleanup: Array<() => void> = [];
  function destroy() {
    if (disposed) return;
    disposed = true;
    active = false;
    for (const remove of cleanup.reverse()) remove();
  }
  const handle = { get active() { return active; }, destroy };
  const view = canvas.ownerDocument.defaultView;
  if (!view?.matchMedia || !view.ResizeObserver || source === canvas || !source.width || !source.height) return handle;
  const contrast = view.matchMedia('(forced-colors: active), (prefers-contrast: more), (prefers-reduced-transparency: reduce)');
  if (contrast.matches) return handle;

  try {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false });
    if (!gl) return handle;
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
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (gl.getError() !== gl.NO_ERROR) throw new Error('Cannot upload glass source');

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
      const { clientWidth: w, clientHeight: h } = canvas;
      if (w && h) {
        const scale = Math.min(view?.devicePixelRatio || 1, 2, 4096 / Math.max(w, h));
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
      }
      draw();
    }
    const reset = () => draw();
    function point(event: PointerEvent) {
      if (reduced.matches) return;
      const rect = canvas.getBoundingClientRect();
      draw(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
    }
    if (motion) {
      canvas.addEventListener('pointermove', point);
      canvas.addEventListener('pointerleave', reset);
      reduced.addEventListener('change', reset);
      cleanup.push(() => {
        canvas.removeEventListener('pointermove', point);
        canvas.removeEventListener('pointerleave', reset);
        reduced.removeEventListener('change', reset);
      });
    }
    const observer = new view.ResizeObserver(resize);
    observer.observe(canvas);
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
