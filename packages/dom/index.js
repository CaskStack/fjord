import { morph, stopMorph } from './morph.js'
const mounts = new WeakMap()
let sequence = 0
const controls = 'button[data-fj-tab],button[data-fj-disclosure],button[data-fj-open],button[data-fj-close]'
const disabled = button => button.matches(':disabled,[aria-disabled="true"]')

/** Enhance native HTML in one root. Mount after the document is available. */
export function mountFjord(root = document) {
  let instance = mounts.get(root)
  if (!instance) {
    instance = create(root)
    mounts.set(root, instance)
  }
  instance.count++
  let released = false
  return {
    refresh() { if (!released) instance.refresh() },
    destroy() {
      if (released) return
      released = true
      if (!--instance.count) {
        mounts.delete(root)
        instance.destroy()
      }
    },
  }
}

function create(root) {
  const doc = root.ownerDocument ?? root
  const originals = new Map()
  const dialogs = new Map()
  let managed
  let groups
  let links
  let menus
  let trigger
  let menu

  // Save each attribute only once, even across selection and markup updates.
  function set(element, key, value) {
    if (!originals.has(element)) originals.set(element, new Map())
    const attrs = originals.get(element)
    if (!attrs.has(key)) attrs.set(key, element.getAttribute(key))
    if (!managed.has(element)) managed.set(element, new Set())
    managed.get(element).add(key)
    if (element.getAttribute(key) === value) return
    if (value === null) element.removeAttribute(key)
    else element.setAttribute(key, value)
  }

  // Removed controls can be reused elsewhere without stale roles or hidden panels.
  function restoreUnused() {
    for (const [el,attrs] of originals) {
      for (const [key,value] of attrs) {
        if (managed.get(el)?.has(key)) continue
        if (value === null) el.removeAttribute(key)
        else el.setAttribute(key, value)
        attrs.delete(key)
      }
      if (!attrs.size) originals.delete(el)
    }
  }

  function byId(id) {
    if (!id || /\s/.test(id)) return null
    const tree = root.getRootNode()
    const el = tree.getElementById ? tree.getElementById(id)
      : Array.from(root.querySelectorAll('[id]')).find(node => node.id === id)
    return el && root.contains(el) ? el : null
  }

  function identify(el,kind) {
    if (!el.id) {
      let id
      do { id = 'fj-' + kind + '-' + ++sequence } while (byId(id) || doc.getElementById(id))
      set(el,'id',id)
    } else if (originals.get(el)?.has('id')) set(el,'id',el.id)
  }

  function activate(group, current) {
    for (const [tab,panel] of group) {
      set(tab, 'aria-selected', String(tab === current))
      set(tab, 'tabindex', tab === current ? '0' : '-1')
      set(panel, 'hidden', tab === current ? null : '')
    }
  }

  function refresh() {
    managed = new Map()
    groups = new Map()
    links = new Map()
    for (const list of root.querySelectorAll('[data-fj-tablist]')) {
      const owner = list.closest('[data-fj-tabs]')
      if (!owner || !root.contains(owner)) continue
      const group = new Map()
      const seen = new Set()
      for (const tab of list.querySelectorAll('button[data-fj-tab]')) {
        if (tab.closest('[data-fj-tablist]') !== list) continue
        const panel = byId(tab.dataset.fjTab)
        if (!panel?.hasAttribute('data-fj-panel') || panel.closest('[data-fj-tabs]') !== owner || seen.has(panel)) continue
        seen.add(panel)
        group.set(tab,panel)
      }
      const available = Array.from(group.keys()).filter(tab => !disabled(tab))
      if (!available.length) continue
      set(list, 'role', 'tablist')
      for (const [tab,panel] of group) {
        groups.set(tab,group)
        identify(tab,'tab')
        set(tab,'role','tab')
        set(tab,'aria-controls',panel.id)
        set(panel,'role','tabpanel')
        set(panel,'aria-labelledby',tab.id)
        set(panel,'tabindex','0')
      }
      activate(group, available.find(tab => tab.getAttribute('aria-selected') === 'true') ?? available[0])
    }

    for (const button of root.querySelectorAll('button[data-fj-disclosure],button[data-fj-open]')) {
      const disclosure = button.hasAttribute('data-fj-disclosure')
      const target = byId(disclosure ? button.dataset.fjDisclosure : button.dataset.fjOpen)
      if (!target || target === button || (!disclosure && target.localName !== 'dialog')) continue
      links.set(button,target)
      set(button,'aria-controls',target.id)
      if (disclosure) {
        set(button,'aria-expanded',String(!target.hidden))
        if (originals.get(target)?.has('hidden')) set(target,'hidden',target.getAttribute('hidden'))
      } else set(button,'aria-haspopup','dialog')
    }
    menus = new Map()
    const claimed = new Set()
    for (const button of root.querySelectorAll('button[data-fj-menu]')) {
      const panel = byId(button.dataset.fjMenu)
      if (!panel || panel.contains(button) || claimed.has(panel)) continue
      const items = Array.from(panel.querySelectorAll('button:not([hidden]),a[href]:not([hidden])'))
      if (!items.length) continue
      claimed.add(panel)
      menus.set(button,panel)
      identify(button,'menu')
      set(button,'hidden',null)
      set(button,'aria-controls',panel.id)
      set(button,'aria-haspopup','menu')
      const open = trigger === button && menu === panel && !disabled(button) && items.some(available)
      set(button,'aria-expanded',String(open))
      set(panel,'hidden',open ? null : '')
      set(panel,'role','menu')
      set(panel,'aria-labelledby',button.id)
      for (const item of items) {
        set(item,'role','menuitem')
        set(item,'tabindex','-1')
      }
    }
    if (menu) {
      if (menus.get(trigger) !== menu || menu.hidden) {
        if (menus.get(trigger) === menu) trigger.focus()
        trigger = menu = null
      } else {
        // The focused action can disappear or become disabled during a server patch.
        const active = menu.getRootNode().activeElement
        if (active !== trigger && (!menu.contains(active) || !available(active))) {
          menuItems(menu)[0]?.focus()
        }
      }
    }
    restoreUnused()
    for (const [dialog,trigger] of dialogs) {
      if (!root.contains(dialog) || !root.contains(trigger)) close(dialog)
    }
  }

  function close(dialog) {
    const button = dialogs.get(dialog)
    dialogs.delete(dialog)
    if (dialog.open) dialog.close()
    if (button?.isConnected) button.focus()
  }
  function closed(event) {
    if (dialogs.has(event.target) && !event.target.open) close(event.target)
  }

  function available(item) {
    return !disabled(item) && !item.hidden
  }

  function menuItems(panel) {
    return Array.from(panel.querySelectorAll('[role=menuitem]')).filter(available)
  }

  function dismiss(restore) {
    const button = trigger
    set(menu,'hidden','')
    set(button,'aria-expanded','false')
    menu = trigger = null
    if (restore) button.focus()
  }

  function outside(event) {
    if (!menu) return
    const path = event.composedPath()
    if (!path.includes(menu) && !path.includes(trigger)) dismiss(false)
  }

  function menuEvent(event) {
    const click = event.type === 'click'
    const button = event.target.closest?.('button[data-fj-menu]')
    const item = event.target.closest?.('[role=menuitem]')
    const key = event.key
    if (!click && (event.altKey || event.ctrlKey || event.metaKey || event.isComposing)) return
    if (menu && trigger === button && (key === 'Escape' || key === 'Tab')) {
      dismiss(false)
      return
    }
    if (menus.has(button)) {
      if (!click && key !== 'ArrowDown' && key !== 'ArrowUp') return
      event.preventDefault()
      if (disabled(button)) return
      if (menu && (click || trigger !== button)) {
        const same = button === trigger
        dismiss(same)
        if (same) return
      }
    } else if (menu && menu.contains(item)) {
      if (click) {
        if (disabled(item)) {
          event.preventDefault()
          event.stopPropagation()
        } else dismiss(true)
        return
      }
      if (key === 'Tab' || key === 'Escape') {
        if (key === 'Escape') event.preventDefault()
        dismiss(true)
        return
      }
      if (key === ' ' && item.localName === 'a') {
        event.preventDefault()
        item.click()
        return
      }
      if (key.length === 1 && key !== ' ') {
        const items = menuItems(menu)
        const start = items.indexOf(item) + 1
        const match = items.slice(start).concat(items.slice(0,start)).find(el =>
          (el.getAttribute('aria-label') || el.textContent).trim().toLowerCase().startsWith(key.toLowerCase()))
        if (match) {
          event.preventDefault()
          match.focus()
        }
        return
      }
      if (!['Home','End','ArrowUp','ArrowDown'].includes(key)) return
      event.preventDefault()
    } else return

    const panel = menus.get(button) ?? menu
    const items = menuItems(panel)
    if (!items.length) return
    if (!menu) {
      menu = panel
      trigger = button
      set(menu,'hidden',null)
      set(trigger,'aria-expanded','true')
      morph(menu,trigger)
    }
    const index = items.indexOf(item)
    const last = key === 'ArrowUp' || key === 'End'
    const pos = index < 0 || key === 'Home' || key === 'End' ? (last ? -1 : 0)
      : (index + items.length + (last ? -1 : 1)) % items.length
    items.at(pos).focus()
  }

  function handle(event) {
    if (event.defaultPrevented) return
    const button = event.target.closest?.(controls)
    if (!button || !root.contains(button) || disabled(button)) return
    const group = groups.get(button)
    if (event.type === 'keydown') {
      if (!group || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return
      const list = button.closest('[data-fj-tablist]')
      const vertical = list.getAttribute('aria-orientation') === 'vertical'
      const rtl = !vertical && doc.defaultView.getComputedStyle(list).direction === 'rtl'
      const prev = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft'
      const next = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight'
      const tabs = Array.from(group.keys()).filter(tab => !disabled(tab))
      const index = tabs.indexOf(button)
      if (index < 0 || !['Home','End',prev,next].includes(event.key)) return
      const target = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs.at(-1)
        : tabs[(index + tabs.length + (event.key === prev ? -1 : 1)) % tabs.length]
      event.preventDefault()
      activate(group,target)
      target.focus()
      return
    }
    const target = links.get(button)
    if (group) {
      event.preventDefault()
      activate(group,button)
    } else if (target && button.hasAttribute('data-fj-disclosure')) {
      event.preventDefault()
      set(target,'hidden',target.hidden ? null : '')
      for (const [trigger,el] of links) {
        if (el === target && trigger.hasAttribute('data-fj-disclosure')) set(trigger,'aria-expanded',String(!el.hidden))
      }
    } else if (target && typeof target.showModal === 'function') {
      event.preventDefault()
      if (!target.open && target.isConnected) {
        target.showModal()
        morph(target,button)
        dialogs.set(target,button)
      }
    } else if (button.hasAttribute('data-fj-close')) {
      const dialog = button.closest('dialog')
      if (dialog && root.contains(dialog) && dialog.open) {
        event.preventDefault()
        dialog.close()
      }
    }
  }

  refresh()
  const observer = new doc.defaultView.MutationObserver(records => {
    if (records.some(record => record.type === 'attributes' ||
      [...record.addedNodes,...record.removedNodes].some(node => node.nodeType === 1))) refresh()
  })
  observer.observe(root, {subtree:true, childList:true, attributeFilter:[
    'data-fj-tabs','data-fj-tablist','data-fj-panel','data-fj-tab','data-fj-open',
    'data-fj-disclosure','data-fj-menu','href','disabled','aria-disabled','id','hidden',
  ]})
  doc.addEventListener('pointerdown',outside,true)
  doc.addEventListener('focusin',outside,true)
  root.addEventListener('click',menuEvent,true)
  root.addEventListener('keydown',menuEvent)
  root.addEventListener('click',handle)
  root.addEventListener('keydown',handle)
  root.addEventListener('close',closed,true)
  return {
    count:0, refresh,
    destroy() {
      observer.disconnect()
      doc.removeEventListener('pointerdown',outside,true)
      doc.removeEventListener('focusin',outside,true)
      root.removeEventListener('click',menuEvent,true)
      root.removeEventListener('keydown',menuEvent)
      root.removeEventListener('click',handle)
      root.removeEventListener('keydown',handle)
      root.removeEventListener('close',closed,true)
      for (const panel of menus.values()) stopMorph(panel)
      for (const dialog of dialogs.keys()) { stopMorph(dialog); close(dialog) }
      managed.clear()
      restoreUnused()
    },
  }
}
