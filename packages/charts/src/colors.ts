export const palette = ['#087dba','#cb571b','#008573','#9554cf','#bd427c','#807400']
// Each default colour keeps 3:1 against light surfaces as it is and has a
// lighter partner that keeps at least 4.5:1 against Fjord's dark surfaces.
export const night = ['#4db3ea','#f08a52','#2fc4a6','#b993f0','#ee7fb0','#d4c445']
/** A CSS colour that follows the colour scheme for defaults and keeps any other colour as given. */
export const shade = (color: string) => palette.includes(color) ? `light-dark(${color},${night[palette.indexOf(color)]})` : color
/** Resolve a scheme-aware colour against an element, for canvas drawing. */
export function resolve(node: HTMLElement, color: string) {
  const previous = node.style.color
  node.style.color = shade(color)
  const value = node.ownerDocument.defaultView?.getComputedStyle(node).color || color
  node.style.color = previous
  return value
}
/** The colour a lit core is tinted from: the dark partner for defaults, otherwise the colour itself. */
export const glowColor = (color: string) => palette.includes(color) ? night[palette.indexOf(color)] : color
