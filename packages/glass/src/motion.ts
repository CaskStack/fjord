export function motionMode(element: HTMLElement) {
  return element.closest('[data-fjord-motion]')?.getAttribute('data-fjord-motion') ?? 'liquid'
}

export function allowsMotion(element: HTMLElement) {
  const mode = motionMode(element)
  return mode !== 'none' && mode !== 'reduced'
}
