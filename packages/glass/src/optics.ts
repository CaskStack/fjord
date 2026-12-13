// A zero refraction token removes distortion but still permits reflected light.
export function optics(element: HTMLElement) {
  const material = element.closest('[data-fjord-material]')?.getAttribute('data-fjord-material');
  const solid = material === 'solid' ||
    element.closest('[data-fjord-preset]')?.getAttribute('data-fjord-preset') === 'contrast';
  const motion = element.closest('[data-fjord-motion]')?.getAttribute('data-fjord-motion') !== 'none';
  const style = element.ownerDocument.defaultView!.getComputedStyle(element);
  function token(name: string, fallback: number) {
    const value = style.getPropertyValue('--fj-glass-' + name).trim();
    return value && Number.isFinite(+value) ? Math.min(1, Math.max(0, +value)) : fallback;
  }
  return {
    solid, motion,
    index: Math.min(1.75,Math.max(1,Number.parseFloat(style.getPropertyValue('--fj-glass-ior')) || 1.49)),
    // The midpoint preserves the original optical path length.
    depth: .5 + token('depth', .5),
    dispersion: token('dispersion', -1),
    refraction: token('refraction', material === 'frosted' ? .4 : material === 'elevated' ? .75 : 1),
    highlight: token('highlight', material === 'crystal' ? .6 : material === 'elevated' ? .9 : .8),
  };
}

// Observe only the path to this control. Moving a subtree changes its scope
// even if it keeps exactly the same dimensions.
export function watchOptics(element: HTMLElement, update: () => void) {
  const filter = ['class', 'style', 'disabled', 'aria-disabled', 'inert', 'draggable', 'data-dragging', 'data-fjord-material', 'data-fjord-motion', 'data-fjord-preset', 'data-fjord-mode'];
  // Ignore renderer writes such as --fj-gleam on pointermove.
  const overrides = (text: string | null) => text?.match(/--fj-glass-[\w-]+\s*:[^;]*/g)?.join(';');
  const path = new Set<Node>();
  const observer = new element.ownerDocument.defaultView!.MutationObserver(records => {
    let dirty = false;
    for (const record of records) {
      if (record.type === 'childList') {
        if (!Array.from(record.removedNodes).some(node => path.has(node))) continue;
        connect();
      } else if (record.attributeName === 'style' &&
        overrides(record.oldValue) === overrides((record.target as Element).getAttribute('style'))) continue;
      dirty = true;
    }
    if (dirty) update();
  });
  function connect() {
    observer.disconnect();
    path.clear();
    // A radio's containing segment or badge is its visual pressure target.
    if (element.matches('label,.fj-liquid-badge')) {
      const input = element.querySelector('input');
      if (input) observer.observe(input, {attributeFilter:['disabled']});
    }
    for (let node: Element | null = element; node; node = node.parentElement) {
      path.add(node);
      observer.observe(node, {attributeFilter: filter, attributeOldValue: true, childList: node !== element});
    }
  }
  connect();
  return () => observer.disconnect();
}
