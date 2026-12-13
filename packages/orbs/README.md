# Fjord orbs

Load the Fjord stylesheet once. Mount an accessible status orb, then opt into the WebGL2 renderer and Web Audio independently.

```js
import '@caskstack/fjord-css'
import { mountOrb, mountWebGLOrb, bindOrbAudio } from '@caskstack/fjord-orbs'

export function showPlayback(host, analyser) {
  const orb = mountOrb(host, { appearance: 'nebula', state: 'speaking', size: 144 })
  const graphics = mountWebGLOrb(orb.element)
  const audio = bindOrbAudio(orb.element, analyser, { gain: 2 })
  return () => {
    audio.destroy()
    graphics.destroy()
    orb.destroy()
  }
}
```

**Nebula** traces a refracted ray through twelve layers of illuminated folds inside a rotating sphere. The material responds to the voice level. Aurora, Glacier and Plasma also support WebGL2. Dots uses its own canvas renderer. Check `graphics.active` to see whether the WebGL enhancement mounted. A missing graphics context leaves the underlying CSS orb and status available.

Supply an existing `AnalyserNode` in your playback graph. The host application owns playback, permissions, audio connections and cleanup. Fjord reads amplitude locally without requesting the microphone, opening an audio context or changing the volume. Use a user gesture to start or resume playback.

The binding applies a nonnegative visual gain to the root mean square of the waveform. It smooths and clamps the result to 0–1 and updates `--fj-amplitude` at most about 30 times per second. Hidden pages, offscreen elements, reduced motion, forced colors and increased contrast pause sampling. Destroying the binding restores the previous inline amplitude. A new binding on the same element replaces the old one. For a manual level, destroy the binding before calling `orb.update({ amplitude: 0.5 })`.

With React, pass a ref to `ThinkingOrb`, enhance the referenced element in an effect and destroy both enhancements during cleanup. The component owns its element.
