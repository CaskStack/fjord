import {
  defineComponent, h, inject, mergeProps, onBeforeUnmount, onMounted, provide,
  ref, useId, watch, withDirectives, vModelText, type App, type PropType, type Ref,
} from 'vue'
import { mountFjord } from '@caskstack/fjord-dom'

export type FjordMaterial = 'glass' | 'crystal' | 'solid' | 'frosted' | 'elevated'
export interface FjordOption { value: string; label: string; disabled?: boolean }

const scope = Symbol('Fjord DOM owner')
const label = { type: String, required: true } as const
const material = String as PropType<FjordMaterial>

/** Enhance native data-fj-* descendants, including replacements after a route change. */
export function useFjord(root: Readonly<Ref<HTMLElement | null>>) {
  onMounted(() => {
    watch(root, (element, _, cleanup) => {
      if (element) cleanup(mountFjord(element).destroy)
    }, { immediate: true, flush: 'post' })
  })
}

export const FjordProvider = defineComponent({
  name: 'FjordProvider',
  props: {
    material, theme: String as PropType<'light' | 'dark'>,
    background: String as PropType<'aurora' | 'glacier' | 'midnight' | 'arctic' | 'fjord' | 'sunset' | 'brand'>,
    motion: String as PropType<'liquid' | 'spring' | 'reduced' | 'none'>,
  },
  setup(p, { slots }) {
    const root = ref<HTMLElement | null>(null)
    if (!inject(scope, false)) {
      provide(scope, true)
      useFjord(root)
    }
    return () => h('div', {
      ref: root, 'data-fjord-material': p.material, 'data-fjord-mode': p.theme,
      'data-fjord-background': p.background, 'data-fjord-motion': p.motion,
    }, slots.default?.())
  },
})

export const FjordButton = defineComponent({
  name: 'FjordButton',
  props: {
    material, variant: String as PropType<'primary' | 'secondary'>,
    type: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' },
  },
  setup(p, { slots }) {
    return () => h('button', {
      type: p.type, class: 'fj-button', 'data-variant': p.variant, 'data-fjord-material': p.material,
    }, slots.default?.())
  },
})

export const FjordSwitch = defineComponent({
  name: 'FjordSwitch', inheritAttrs: false,
  props: { label, material, modelValue: Boolean },
  emits: { 'update:modelValue': (next: boolean) => typeof next === 'boolean' },
  setup(p, { attrs, emit }) {
    return () => h('label', { class: 'fj-choice' }, [
      h('input', mergeProps(attrs, {
        class: 'fj-choice-input', 'data-fjord-material': p.material,
        role: 'switch', type: 'checkbox', checked: p.modelValue,
        onChange: (e: Event) => emit('update:modelValue', (e.target as HTMLInputElement).checked),
      })), p.label,
    ])
  },
})

const fieldProps = {
  label, material, id: String, hint: String, error: String,
  modelValue: { type: String, default: '' },
}
const updateString = { 'update:modelValue': (next: string) => typeof next === 'string' }

function field(p: { id?: string; label: string; error?: string; hint?: string; material?: string },
  uid: string, attrs: Record<string, unknown>, render: (props: Record<string, unknown>) => ReturnType<typeof h>) {
  const id = p.id || uid
  const description = [attrs['aria-describedby'], p.hint && id + '-hint', p.error && id + '-error'].filter(Boolean)
  return h('div', { class: 'fj-field' }, [
    h('label', { for: id }, p.label),
    render(mergeProps(attrs, {
      id, class: 'fj-input', 'data-fjord-material': p.material,
      'aria-invalid': p.error ? 'true' : attrs['aria-invalid'],
      'aria-describedby': description.join(' ') || undefined,
    })),
    p.hint && h('small', { id: id + '-hint' }, p.hint),
    p.error && h('small', { id: id + '-error', role: 'alert' }, p.error),
  ])
}

export const FjordField = defineComponent({
  name: 'FjordField', inheritAttrs: false,
  props: {
    ...fieldProps, type: { type: String as PropType<'text' | 'search' | 'email' | 'tel' | 'url' | 'password'>, default: 'text' },
  },
  emits: updateString,
  setup(p, { attrs, emit }) {
    const uid = useId()
    return () => field(p, uid, attrs, props => withDirectives(h('input', {
      ...props, type: p.type, value: p.modelValue,
      'onUpdate:modelValue': (value: string) => emit('update:modelValue', value),
    }), [[vModelText, p.modelValue]]))
  },
})

const options = { type: Array as PropType<readonly FjordOption[]>, required: true } as const

export const FjordSelect = defineComponent({
  name: 'FjordSelect', inheritAttrs: false,
  props: { ...fieldProps, options },
  emits: updateString,
  setup(p, { attrs, emit }) {
    const uid = useId()
    return () => field(p, uid, attrs, props => h('select', mergeProps(props, {
      value: p.modelValue,
      onChange: (e: Event) => emit('update:modelValue', (e.target as HTMLSelectElement).value),
    }), p.options.map(o => h('option', {
      key: o.value, value: o.value, selected: o.value === p.modelValue, disabled: o.disabled,
    }, o.label))))
  },
})

export const FjordTabs = defineComponent({
  name: 'FjordTabs',
  props: { label, material, items: options, modelValue: String },
  emits: updateString,
  setup(p, { slots, emit }) {
    const id = useId()
    const fallback = ref('')
    return () => {
      const enabled = p.items.map((o, i) => o.disabled ? -1 : i).filter(i => i >= 0)
      const active = enabled.find(i => p.items[i].value === (p.modelValue ?? fallback.value)) ?? enabled[0]
      const select = (i: number) => {
        if (i === active) return
        fallback.value = p.items[i].value
        emit('update:modelValue', fallback.value)
      }
      function move(e: KeyboardEvent, index: number) {
        const target = e.currentTarget as HTMLElement
        const rtl = target.ownerDocument.defaultView?.getComputedStyle(target).direction === 'rtl'
        const step = rtl ? -1 : 1
        const n = enabled.length
        const at = enabled.indexOf(index)
        let next: number
        switch (e.key) {
          case 'Home': next = 0; break
          case 'End': next = n - 1; break
          case 'ArrowRight': next = (at + step + n) % n; break
          case 'ArrowLeft': next = (at - step + n) % n; break
          default: return
        }
        e.preventDefault()
        const i = enabled[next]
        target.parentElement?.querySelectorAll('button')[i]?.focus()
        select(i)
      }
      return h('div', { class: 'fj-tabs', 'data-fjord-material': p.material }, [
        h('div', { role: 'tablist', 'aria-label': p.label }, p.items.map((o, i) => h('button', {
          key: o.value, id: id + '-tab-' + i, type: 'button', role: 'tab', disabled: o.disabled,
          'aria-selected': i === active, 'aria-controls': id + '-panel-' + i, tabindex: i === active ? 0 : -1,
          onClick: () => select(i), onKeydown: (e: KeyboardEvent) => move(e, i),
        }, o.label))),
        ...p.items.map((o, i) => h('div', {
          key: o.value, role: 'tabpanel', id: id + '-panel-' + i,
          'aria-labelledby': id + '-tab-' + i, hidden: i !== active, tabindex: 0,
        }, slots[o.value]?.() ?? slots.default?.({ item: o }))),
      ])
    }
  },
})

export const FjordDialog = defineComponent({
  name: 'FjordDialog',
  props: { title: label, material, modelValue: Boolean, closeLabel: { type: String, default: 'Close' } },
  emits: { 'update:modelValue': (next: boolean) => typeof next === 'boolean' },
  setup(p, { slots, emit }) {
    const id = useId()
    const dialog = ref<HTMLDialogElement | null>(null)
    function sync() {
      const el = dialog.value
      if (!el || el.open === p.modelValue) return
      if (p.modelValue) el.showModal()
      else el.close()
    }
    onMounted(sync)
    watch(() => p.modelValue, sync, { flush: 'post' })
    onBeforeUnmount(() => { if (dialog.value?.open) dialog.value.close() })
    const close = () => emit('update:modelValue', false)
    return () => h('dialog', {
      ref: dialog, class: 'fj-modal fj-pane', 'data-fjord-material': p.material,
      'aria-labelledby': id, onClose: () => { if (p.modelValue && !dialog.value?.open) close() },
    }, [
      h('div', { class: 'fj-modal-heading' }, [
        h('h2', { id }, p.title),
        h('button', { class: 'fj-button', type: 'button', 'data-variant': 'secondary', onClick: close }, p.closeLabel),
      ]), slots.default?.(),
    ])
  },
})

const components = { FjordProvider, FjordButton, FjordField, FjordSelect, FjordSwitch, FjordTabs, FjordDialog }

export const FjordPlugin = {
  install(app: App) {
    for (const [name, component] of Object.entries(components)) app.component(name, component)
  },
}

export function fjordNuxtPlugin({ vueApp }: { vueApp: App }) {
  vueApp.use(FjordPlugin)
}
