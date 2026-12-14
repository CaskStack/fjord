# Fjord glass

Load the Fjord stylesheet and use the `fj-liquid` class for the CSS finish. To refract an arbitrary page backdrop using the browser compositor, use `mountLiquidGlass(element)` or `observeLiquidGlass(root)`. For a painted canvas, use WebGL2 to sample the region under each control.

Use <code>&lt;input class="fj-liquid" type="checkbox" role="switch"&gt;</code> or <code>&lt;input class="fj-liquid" type="range"&gt;</code> with a visible label. CSS expands the thumb into a translucent lens while pressed. The switch also expands in transit. Reduced motion keeps the thumb steady as the value changes.

Mounted switches follow horizontal drags and commit at the midpoint on release. A cancelled swipe leaves the value intact. Native range inputs keep browser keyboard and form behavior. The thumb expands on contact, stretches with horizontal speed and relaxes on a damped spring. Reduced motion disables the spring. No frame loop runs at rest.

## Liquid motion

Liquid is the default. Use `data-fjord-motion="reduced"` on a control or container for brief color fades without elastic movement. Use `spring` or `soft` for the earlier styles. Buttons compress and release a moving reflection. Switches and selection lenses overshoot slightly before settling. Mounted controls also respond to pull direction, drag speed and quick taps. The setting leaves colors and form values alone. Choose `none` to suppress motion in a nested region. Reduced motion takes priority.

## Material optics

The SVG map and WebGL shader trace light through the same rounded edge profile with Snell’s law. WebGL adds angle-dependent Fresnel highlights. Set `--fj-glass-ior` between 1 and 1.75 (default 1.49). At 1 the model has no index contrast. Try 1.33 for a gentler bend. Use `--fj-glass-depth` from 0 to 1 for thickness and `--fj-glass-dispersion` from 0 to 1 for color separation. On browsers that cannot sample a native slider track the thumb uses a CSS highlight and magnified band.

Set `--fj-glass-bevel` to a fraction of the shorter side from 0.08 to 0.45. The default is 0.32. The curved region extends up to 22 CSS pixels inward. The center remains flat. A narrow edge also limits the maximum displacement. Each corner uses its own radius, capped at half the shorter side. Elliptical corners use the first radius as a circular approximation.

Try **Show refraction grid** in the [Glass Designer](https://caskstack.github.io/fjord/docs/#glass-designer). Adjust **Edge width**, then **Lens depth**. The grid is a preview aid and stays out of exported CSS. The broad shadow follows the tilt during lateral pulls while the contact shadow stays attached.

Set `data-fjord-material` on the control or a parent. The nearest material wins. The table gives the relative strength of the SVG and WebGL displacement and the intensity of WebGL highlights.

| Material | Refraction | Highlight |
| --- | ---: | ---: |
| Crystal | 1 | 0.10 |
| Glass or no material | 1 | 0.12 |
| Frosted | 0.4 | 0.10 |
| Elevated | 0.75 | 0.09 |
| Solid | Off | Off |

```html
<section data-fjord-material="crystal" style="--fj-glass-refraction:.65; --fj-glass-highlight:.4">
  <button class="fj-liquid" type="button">Save</button>
</section>
```

Use numbers from 0 to 1 for both CSS properties. The table assumes the matching Fjord stylesheet. Without a material light token WebGL defaults to 0.12. At zero refraction, SVG displacement stops and WebGL samples the undistorted source. An explicit WebGL `highlight` option overrides the CSS intensity. A material change or a direct edit to these inline properties updates mounted controls automatically. Use `data-fjord-motion="none"` to stop pointer tracking for a subtree.

Solid material, the contrast preset, forced colors, increased contrast and reduced transparency suspend the lens and restore it automatically when allowed. A nested glass material inside a solid group can restore optics, subject to contrast and transparency preferences. Reduced motion suspends SVG displacement and keeps WebGL lighting still.

## Native controls over a canvas

```html
<div style="position:relative;display:flex;gap:1rem;padding:1rem;flex-wrap:wrap">
  <canvas id="paint" aria-hidden="true" width="640" height="180"
    style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></canvas>
  <button class="fj-liquid" type="button" data-lens style="position:relative;color:#0a2634">Save</button>
  <label class="fj-liquid" data-lens style="position:relative;display:inline-flex;align-items:center;color:#0a2634">
    <input type="checkbox" role="switch" name="alerts"> Alerts
  </label>
</div>
```

```js
import { mountGlassControl } from '@caskstack/fjord-glass'

const paint = document.querySelector('#paint')
const ctx = paint.getContext('2d')
const gradient = ctx.createLinearGradient(0, 0, 640, 80)
gradient.addColorStop(0, '#88ebcf')
gradient.addColorStop(1, '#ceafff')
ctx.fillStyle = gradient
ctx.fillRect(0, 0, 640, 180)
ctx.fillStyle = '#fff'
ctx.fillRect(60, 0, 22, 180)

const lenses = Array.from(document.querySelectorAll('[data-lens]'),
  host => mountGlassControl(host, paint, {highlight: .8, motion: true}))

// After repainting the canvas or moving controls
lenses.forEach(lens => lens.refresh())

// On teardown
// lenses.forEach(lens => lens.destroy())
```

The host must accept children. Wrap an input, range or select in a label with a defined box. The lens sits behind the contents and ignores pointer events. A second mount replaces the first lens on the same host. Set `--fj-refraction-opacity` on the host to tune the strength of the overlay. Check text contrast against your own scene.

The source must be a readable canvas. For aligned rendering, use an unpadded, borderless source covering the controls. An offscreen source with no layout dimensions uses a centered crop. There is no DOM screen capture. Geometry updates on resize. Call `refresh()` for a new snapshot after repainting or repositioning. Use a small number of simultaneous lenses, as each requires its own WebGL context and texture. Use `mountGlass(outputCanvas, sourceCanvas, options)` for an independent output canvas.

Check `active` to see whether enhancement succeeded. If WebGL2 is unavailable, a texture upload fails or a context is lost, the control keeps its CSS fallback. Remount after correcting the rendering issue. Call `destroy()` before removing controls to release resources.

## Pressure in a material scope

Call `const controls = observeHighlights(root)` once on a stable root with
`data-fjord-material="glass"`. This includes subsequently inserted controls.
The handler animates discrete actions, switches and range thumbs. It leaves
editing, focus, native range values and application drag operations in place.
Use `data-fjord-motion="none"` to disable spring motion. Call
`controls.destroy()` on teardown. For explicit `.fj-liquid` lenses also use
`observeLiquidGlass(root)`. React's FjordProvider handles scoped pressure.
