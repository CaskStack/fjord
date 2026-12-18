/** A full-screen triangle shared by every Fjord fragment shader. */
export const vertex = `#version 300 es
out vec2 p;
void main() {
  p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(p, 0., 1.);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 p;
out vec4 color;
uniform float time, level;
uniform int material, activity;

vec3 aurora(vec3 q) {
  vec3 tint = vec3(.025, .056, .22);
  for (int i = 0; i < 5; ++i) {
    float k = float(i);
    float x = q.x * 3. + k * .91 + time * .68;
    float y = q.y + .32 * cos(x + sin(q.y * 3. + time)) + k * .13 - .24;
    float curtain = exp(-abs(y) * 11.) * (.64 + .36 * sin(x * 1.72 + time));
    tint += mix(vec3(.49,.16,.84), vec3(.0,.95,.8), k * .25) * curtain;
  }
  return tint;
}

vec3 glacier(vec3 q) {
  vec3 crystal = q * 3.2 + .22 * sin(time + q.zxy);
  float first = 8., second = 8.;
  for (int i = 0; i < 14; ++i) {
    float k = float(i);
    vec3 center = sin(vec3(2.4, 5.3, 3.5) * k + vec3(.23,.61,1.)) * 2.9;
    float d = distance(crystal, center);
    second = min(second, max(first, d));
    first = min(first, d);
  }
  float seam = second - first;
  return mix(vec3(.02,.14,.52), vec3(.55,.94,1.), clamp(.4 * first + .23 * q.y, 0., 1.))
    + vec3(.67,.91,1.) * exp(-seam * 16.) * .7;
}

vec3 plasma(vec3 q) {
  float radius = length(q.xy);
  float theta = atan(q.y, q.x + .00001);
  float waves = 6. * theta + 3. * sin(radius * 5. - time * 1.7 + theta * 2.);
  float arc = abs(sin(waves + time + .3 * sin(17. * theta - time)));
  return vec3(.19,.01,.26) + vec3(1.,.16,.47) * exp(-arc * 4.)
    + vec3(1.,.79,.26) * exp(-3.9 * radius) * 2.;
}

// Integrate luminous gyroid folds front to back inside a refractive sphere.
vec3 nebula(vec3 front, vec3 path) {
  vec3 radiance = vec3(0.);
  float transmission = 1.;
  float pulse = 1. - .19 * level;
  for (int i = 0; i < 12; ++i) {
    vec3 point = front + path * ((float(i) + .5) / 12.);
    vec3 q = point * (4.2 * pulse);
    q += .74 * sin(q.zxy * .81 + vec3(.5,1.,.7) * time);
    float field = dot(sin(q),cos(q.yzx));
    float density = exp(-abs(field) * 4.2);
    float filament = density * density * density;
    float mixLight = smoothstep(-.8, .9, point.y - point.x + .38 * sin(q.z + time));
    vec3 tint = mix(vec3(.25,.075,.88),vec3(.08,.94,.95),mixLight);
    tint = mix(tint, vec3(1.,.53,.31), smoothstep(.28,.9, point.x + .48 * point.y));
    float core = exp(-6. * dot(point,point));
    radiance += transmission * (tint * (.32 * density + .47 * filament)
      + vec3(.08,.17,.27) * core * (1. + 1.6 * level));
    transmission *= 1. - .34 * density;
  }
  return vec3(.028,.035,.16) + radiance * (.84 + .44 * level);
}

void main() {
  float z = sqrt(max(0., 1. - dot(p,p)));
  vec3 normal = vec3(p, z);
  // Follow the view ray through the shell to two depths in the sphere.
  vec3 ray = refract(vec3(0,0,-1), normal, .68);
  float chord = -2. * dot(normal, ray);
  vec3 q = normal + .21 * chord * ray;
  vec3 back = normal + .78 * chord * ray;
  float yaw = time * .39;
  mat2 turn = mat2(cos(yaw), sin(yaw), -sin(yaw), cos(yaw));
  q.xz = turn * q.xz;
  back.xz = turn * back.xz;
  q.xy *= 1. - .12 * level;
  vec3 rgb;
  if (material == 3) {
    vec3 front = normal;
    vec3 path = chord * ray;
    front.xz = turn * front.xz;
    path.xz = turn * path.xz;
    rgb = nebula(front,path);
  } else {
    rgb = material == 2 ? plasma(q) : material == 1 ? glacier(q) : aurora(q);
    vec3 deep = material == 2 ? plasma(back) : material == 1 ? glacier(back) : aurora(back);
    rgb = mix(rgb, deep, .32 * z);
  }
  if (activity == 1) rgb += .62 * pow(max(0., dot(p, vec2(cos(time*2.),sin(time*2.)))), 9.);
  if (activity == 2) rgb += .22 * pow(.5 + .5 * sin(18.*p.y - time*3.), 5.);
  if (activity == 3) rgb *= .54 + .28 * level;
  if (activity == 4) rgb = vec3(.03,.86,.56) * z;
  if (activity == 5) rgb = vec3(1.,.13,.32) * z;
  // Fixed studio lights reflected by the moving core's glass shell.
  vec3 light = normalize(vec3(-.56,.76,.52));
  float diffuse = max(0., dot(normal, light));
  float fresnel = pow(1. - z, 3.);
  vec3 reflection = reflect(vec3(0,0,-1), normal);
  float key = max(0., dot(reflection, normalize(vec3(-.62,.77,.19))));
  float edge = max(0., dot(reflection, normalize(vec3(.56,-.4,-.73))));
  float caustic = exp(-90. * pow(abs(z - .39), 2.)) * max(0., -.6*p.y + .4*p.x);
  rgb *= (.19 + .59*z + .52*diffuse);
  rgb += vec3(.49,.83,1.) * (fresnel*.92 + edge*edge*edge*.39 + caustic*.7);
  rgb += vec3(.94,.98,1.) * (.36*pow(key, 9.) + .96*pow(key, 94.) + .09*diffuse);
  rgb += .19 * smoothstep(.4, .98, reflection.y);
  color = vec4(rgb, 1.);
}`;

/** Compile the shared vertex stage with a fragment shader and make it current.
 * Returns null without a program. Throws when the shaders fail to link. */
export function linkProgram(gl: WebGL2RenderingContext, fragmentSource: string, cleanups: (() => void)[]) {
  const program = gl.createProgram();
  if (!program) return null;
  cleanups.push(() => gl.deleteProgram(program));
  for (const [kind, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
    const shader = gl.createShader(kind);
    if (!shader) throw new Error('Shader unavailable');
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Shader unavailable');
  gl.useProgram(program);
  return program;
}

/** Enhance an existing Fjord orb. Its CSS and accessible label remain available without WebGL. */
export function mountWebGLOrb(element: HTMLElement) {
  const doc = element.ownerDocument;
  const view = doc.defaultView;
  const canvas = doc.createElement('canvas');
  const cleanups: (() => void)[] = [];
  let frame = 0;
  let active = false;
  function destroy() {
    active = false;
    view?.cancelAnimationFrame(frame);
    while (cleanups.length) cleanups.pop()?.();
  }
  const handle = { get active() { return active; }, destroy };
  if (element.dataset.appearance === 'dots' || !view?.matchMedia || !view.IntersectionObserver || !view.ResizeObserver || element.dataset.renderer === 'webgl') return handle;
  const contrast = view.matchMedia('(forced-colors: active), (prefers-contrast: more)');
  const reduced = view.matchMedia('(prefers-reduced-motion: reduce)');
  if (contrast.matches) return handle;

  try {
    const gl = canvas.getContext('webgl2', { depth: false, antialias: false });
    if (!gl) return handle;
    const program = linkProgram(gl, fragment, cleanups);
    if (!program) return handle;
    const time = gl.getUniformLocation(program, 'time');
    const material = gl.getUniformLocation(program, 'material');
    const activity = gl.getUniformLocation(program, 'activity');
    const level = gl.getUniformLocation(program, 'level');

    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:50%';
    element.prepend(canvas);
    element.dataset.renderer = 'webgl';
    cleanups.push(() => {
      canvas.remove();
      delete element.dataset.renderer;
    });

    let visible = true;
    let previous = 0;
    let elapsed = 0;
    const draw = (now: number, force = false) => {
      if (!active || !visible || doc.hidden) return;
      const { state, appearance } = element.dataset;
      const animate = !reduced.matches && state !== 'success' && state !== 'error';
      if (animate) frame = view.requestAnimationFrame(draw);
      if (!force && previous && now - previous < 32) return;
      if (previous) elapsed += Math.min(80, now - previous) * (state === 'idle' ? .0003 : .001);
      previous = now;
      gl.uniform1f(time, reduced.matches ? 0 : elapsed);
      gl.uniform1f(level, reduced.matches ? 0 : Number(element.style.getPropertyValue('--fj-amplitude')) || 0);
      gl.uniform1i(material, appearance === 'nebula' ? 3 : appearance === 'plasma' ? 2 : appearance === 'glacier' ? 1 : 0);
      gl.uniform1i(activity, ['thinking','searching','composing','listening','success','error'].indexOf(state === 'speaking' ? 'listening' : state || 'idle'));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const refresh = () => {
      view.cancelAnimationFrame(frame);
      if (!active) return;
      const size = Math.min(512, Math.max(1, Math.round(element.clientWidth * view.devicePixelRatio)));
      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = canvas.height = size;
        gl.viewport(0, 0, size, size);
      }
      draw(view.performance.now(), true);
    };
    const changes = new view.MutationObserver(refresh);
    const resize = new view.ResizeObserver(refresh);
    const intersection = new view.IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    });
    changes.observe(element, {attributeFilter:['data-state','data-appearance','style']});
    resize.observe(element);
    intersection.observe(element);
    doc.addEventListener('visibilitychange', refresh);
    reduced.addEventListener('change', refresh);
    contrast.addEventListener('change', destroy);
    canvas.addEventListener('webglcontextlost', destroy);
    cleanups.push(() => {
      changes.disconnect();
      resize.disconnect();
      intersection.disconnect();
      doc.removeEventListener('visibilitychange', refresh);
      reduced.removeEventListener('change', refresh);
      contrast.removeEventListener('change', destroy);
      canvas.removeEventListener('webglcontextlost', destroy);
    });
    active = true;
    refresh();
  } catch {
    destroy();
  }
  return handle;
}
