// Builds a paste-ready prompt for an AI coding agent from one reference entry.
// Everything comes from reference.js data, so prompts never drift from the docs.
const site = 'https://caskstack.github.io/fjord/'

export function agentPrompt(item, base = site) {
  const vue = item.group === 'Vue' || item.name.startsWith('Vue.')
  const name = item.exportName || item.name.replace(/^Vue\./, '')
  const pkg = item.package || (vue ? '@caskstack/fjord-vue' : '@caskstack/fjord-react')
  const lines = [
    'Use the Fjord UI ' + (vue ? 'Vue' : 'React') + ' component ' + name + ' in this project.',
    '',
    item.description,
    '',
    'Install and import:',
    '  npm install ' + base + 'npm/css.tgz ' + base + 'npm/' + (vue ? 'vue' : pkg.endsWith('charts') ? 'charts' : pkg.endsWith('workspace') ? 'workspace' : 'react') + '.tgz',
    "  import '@caskstack/fjord-css'",
    '  import { ' + name + " } from '" + pkg + "'",
    '',
    'Props and behavior: ' + item.props,
    '',
    'Example:',
    String(item.code).replace(/^/gm, '  '),
    '',
    'Rules:',
    '- Import the stylesheet once. Style with --fj-* tokens; do not add Tailwind, animation libraries or other dependencies.',
    '- Keep motion behind prefers-reduced-motion and data-fjord-motion=none|reduced. UI motion stays under 300ms with the single Fjord ease-out curve.',
    '- Keep real roles, keyboard operation, visible focus and aria-live for changing values. Offer a keyboard alternative to any gesture.',
    '- Respect data-fjord-material=solid, forced-colors and the contrast preset.',
    '',
    'Reference: ' + base + 'docs/#' + (vue ? 'vue' : name),
    'Machine-readable index: ' + base + 'llms.txt and ' + base + 'registry.json'
  ]
  return lines.join('\n')
}

// Copies text; falls back to a hidden textarea and execCommand when the async
// clipboard is unavailable. Resolves to 'Copied' or 'Copy failed'.
export async function copyText(text, doc = document) {
  try {
    await navigator.clipboard.writeText(text)
    return 'Copied'
  } catch {}
  const area = doc.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
  doc.body.append(area)
  area.select()
  let ok = false
  try { ok = doc.execCommand('copy') } catch {}
  area.remove()
  return ok ? 'Copied' : 'Copy failed'
}
