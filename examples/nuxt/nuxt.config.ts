export default defineNuxtConfig({
  srcDir: '.',
  ssr: true,
  // Keep Fjord's runtime clamp() expressions intact on Nuxt 3.
  postcss: { plugins: { cssnano: { preset: ['default', { calc: false }] } } },
  css: ['@caskstack/fjord-css'],
})
