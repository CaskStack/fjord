// Delegate from a stable ancestor so Livewire can replace child controls.
export function installGlassActions(root = document) {
  const controller = new AbortController()
  const options = {signal: controller.signal}
  const doc = root.ownerDocument || root
  const disclosure = 'details[data-fj-disclosure]'

  function closeOthers(target) {
    root.querySelectorAll(disclosure + '[open]').forEach(item => {
      if (!item.contains(target)) item.open = false
    })
  }

  doc.addEventListener('focusin', event => closeOthers(event.target), options)
  doc.addEventListener('click', event => {
    closeOthers(event.target)
    if (!root.contains(event.target)) return
    const button = event.target.closest('button, a[href]')
    if (!button || event.defaultPrevented) return
    if (button.matches('[data-fj-dismiss]')) {
      button.closest('.fj-glass-toast')?.remove()
      return
    }

    // Return focus to the summary before a modal records its opener.
    const menu = button.closest(disclosure)
    if (menu) {
      menu.open = false
      menu.querySelector('summary')?.focus()
    }

    const id = button.getAttribute('commandfor')
    const dialog = id && doc.getElementById(id)
    if (!dialog || !dialog.matches('dialog.fj-glass-dialog') || !root.contains(dialog)) return
    const command = button.getAttribute('command')
    if (command === 'show-modal' || command === 'close') {
      event.preventDefault()
      if (command === 'show-modal' && !dialog.open) dialog.showModal()
      if (command === 'close') dialog.close()
    }
  }, options)

  root.addEventListener('keydown', event => {
    const menu = event.target.closest(disclosure)
    if (!menu || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === 'Escape' && menu.open) {
      event.preventDefault()
      menu.open = false
      menu.querySelector('summary')?.focus()
      return
    }
    if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return
    const entries = [...menu.querySelectorAll('.fj-glass-menu > :is(a[href],button:enabled):not([hidden])')]
    if (!entries.length) return
    event.preventDefault()
    menu.open = true
    const current = entries.indexOf(event.target)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? entries.length - 1 :
      event.key === 'ArrowDown' ? (current + 1) % entries.length :
      current <= 0 ? entries.length - 1 : current - 1
    entries[next].focus()
  }, options)

  return {destroy: () => controller.abort()}
}
