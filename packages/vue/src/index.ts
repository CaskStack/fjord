import {
  defineComponent, h, inject, mergeProps, onBeforeUnmount, onMounted, onUpdated, provide,
  ref, useId, watch, withDirectives, vModelText, type App, type PropType, type Ref, type VNode,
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
      // Keep the modal open until the parent accepts the close request.
      // A file input's cancel event bubbles; only the dialog's own cancel closes it.
      onCancel: (event: Event) => { if (event.target !== event.currentTarget) return; event.preventDefault(); close() },
      'aria-labelledby': id, onClose: () => { if (p.modelValue && !dialog.value?.open) close() },
    }, [
      h('div', { class: 'fj-modal-heading' }, [
        h('h2', { id }, p.title),
        h('button', { class: 'fj-button', type: 'button', 'data-variant': 'secondary', onClick: close }, p.closeLabel),
      ]), slots.default?.(),
    ])
  },
})

export type FjordAgentState = 'idle' | 'thinking' | 'searching' | 'calling' | 'writing' | 'waiting' | 'done' | 'error' | 'stopped'
export type FjordToolCallState = 'pending' | 'running' | 'done' | 'error' | 'denied'
export interface FjordAgentStep { id: string; title: string; detail?: string; state: 'pending' | 'active' | 'done' | 'error' | 'skipped' }
export type FjordAgentPart =
  | { type: 'user'; id: string; text: string }
  | { type: 'text'; id: string; text: string; streaming?: boolean }
  | { type: 'reasoning'; id: string; text: string; streaming?: boolean; seconds?: number }
  | { type: 'tool'; id: string; name: string; state: FjordToolCallState; summary?: string; input?: unknown; output?: unknown; error?: string }
  | { type: 'approval'; id: string; title: string; description?: string; tool?: string; input?: unknown; state?: 'pending' | 'approved' | 'denied' }
  | { type: 'steps'; id: string; label: string; steps: readonly FjordAgentStep[] }

const agentStates: Record<FjordAgentState, [string, string]> = {
  idle: ['Ready', 'idle'], thinking: ['Thinking', 'thinking'], searching: ['Searching', 'searching'],
  calling: ['Using a tool', 'working'], writing: ['Writing', 'composing'], waiting: ['Waiting for approval', 'breathing'],
  done: ['Done', 'success'], error: ['Something went wrong', 'error'], stopped: ['Stopped', 'idle'],
}
const orbLabel = (orb: string) => orb === 'success' ? 'Completed' : orb === 'error' ? 'Something went wrong' : orb[0].toUpperCase() + orb.slice(1)
const busy = (state: FjordAgentState) => !['idle', 'waiting', 'done', 'error', 'stopped'].includes(state)
const agentState = { type: String as PropType<FjordAgentState>, required: true } as const
const asCode = (value: unknown) => typeof value === 'string' ? value : JSON.stringify(value, null, 2)
const toolLabels = { pending: 'Queued', running: 'Running', done: 'Completed', error: 'Failed', denied: 'Denied' }
const stepLabels = { pending: 'Not started', active: 'In progress', done: 'Completed', error: 'Failed', skipped: 'Skipped' }
const paths: Record<string, string> = { done: 'm4 8.5 3 3 5-6', error: 'm5 5 6 6m0-6-6 6', denied: 'M4.5 8h7', skipped: 'M4.5 8h7' }
const glyph = (state: string) => h('svg', {
  class: 'fj-agent-glyph', 'data-state': state, viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': 'true', fill: 'none',
  stroke: 'currentColor', 'stroke-width': 1.75, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
}, paths[state] ? h('path', { d: paths[state], pathLength: 1 }) : h('circle', { cx: 8, cy: 8, r: 5.5, pathLength: 1 }))
/** An optional listener declared as a prop, so adding or removing it renders the button it controls. */
const listener = Function as PropType<() => void>
const shimmer = (on: boolean) => on ? { class: 'fj-shimmer' } : null
const unknown = { type: null as unknown as PropType<unknown> }
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

/** One line that says what the agent is doing. The orb mirrors the state. */
export const FjordAgentStatus = defineComponent({
  name: 'FjordAgentStatus',
  props: {
    state: agentState, label: String, detail: String,
    appearance: { type: String as PropType<'aurora' | 'glacier' | 'plasma' | 'nebula'>, default: 'aurora' },
  },
  setup(p, { slots }) {
    return () => {
      const [text, orb] = agentStates[p.state]
      const detail = slots.detail?.() ?? p.detail
      return h('div', { role: 'status', class: 'fj-agent-status', 'data-state': p.state }, [
        h('span', { 'aria-hidden': 'true' }, h('span', {
          role: 'status', class: 'fj-orb', 'data-state': orb, 'data-appearance': p.appearance,
          style: { '--fj-orb-size': '22px', '--fj-amplitude': 0 },
        }, [h('span', { 'aria-hidden': 'true', class: 'fj-wave' }), h('span', {
          style: { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' },
        }, orbLabel(orb))])),
        h('span', shimmer(busy(p.state)), p.label ?? text),
        detail != null && h('small', detail),
      ])
    }
  },
})

/** Fades in each newly received fragment without animating text already shown. */
export const FjordStreamingText = defineComponent({
  name: 'FjordStreamingText',
  props: { text: { type: String, required: true }, streaming: Boolean },
  setup(p) {
    let shown = ''
    let cuts = [0]
    return () => {
      if (!p.streaming || !p.text.startsWith(shown)) cuts = [0]
      else if (p.text.length > shown.length && shown) cuts.push(shown.length)
      shown = p.streaming ? p.text : ''
      // Merge the oldest fragments so a long reply keeps a small, stable DOM.
      if (cuts.length > 12) cuts = [0, ...cuts.slice(-11)]
      const marks = cuts
      return h('div', { class: 'fj-stream', 'aria-busy': p.streaming || undefined, 'data-streaming': p.streaming || undefined },
        marks.map((start, i) => h('span', { key: start }, p.text.slice(start, marks[i + 1]))))
    }
  },
})

/** A disclosure that follows the reasoning while it streams and collapses when it ends. */
export const FjordReasoning = defineComponent({
  name: 'FjordReasoning',
  props: { streaming: Boolean, seconds: Number, label: String, defaultOpen: Boolean },
  setup(p, { slots }) {
    const open = ref(p.defaultOpen || p.streaming)
    let chosen = false
    watch(() => [p.streaming, p.defaultOpen], () => { if (!chosen) open.value = p.defaultOpen || p.streaming })
    return () => {
      const text = p.label ?? (p.streaming ? 'Thinking' : p.seconds == null ? 'Thought process'
        : 'Thought for ' + p.seconds + (p.seconds === 1 ? ' second' : ' seconds'))
      return h('details', {
        class: 'fj-reasoning', open: open.value, 'data-streaming': p.streaming || undefined,
        onToggle: (e: Event) => { open.value = (e.currentTarget as HTMLDetailsElement).open },
      }, [
        h('summary', { onClick: () => { chosen = true } }, h('span', shimmer(p.streaming), text)),
        h('div', slots.default?.()),
      ])
    }
  },
})

/** One tool invocation with its state. Expands to show arguments and the result. */
export const FjordToolCall = defineComponent({
  name: 'FjordToolCall',
  props: {
    name: { type: String, required: true }, state: { type: String as PropType<FjordToolCallState>, required: true },
    summary: String, input: unknown, output: unknown, error: String, defaultOpen: Boolean,
  },
  setup(p, { slots }) {
    return () => {
      const summary = slots.summary?.() ?? p.summary
      const head = [glyph(p.state), h('code', p.name), summary != null && h('span', summary), h('small', toolLabels[p.state])]
      const attrs = { class: 'fj-tool', 'data-state': p.state }
      if (p.input === undefined && p.output === undefined && !p.error) return h('div', attrs, h('div', { class: 'fj-tool-head' }, head))
      return h('details', { ...attrs, open: p.defaultOpen || undefined }, [
        h('summary', { class: 'fj-tool-head' }, head),
        h('div', { class: 'fj-tool-body' }, [
          p.input !== undefined && [h('strong', 'Input'), h('pre', { tabindex: 0 }, asCode(p.input))],
          p.output !== undefined && [h('strong', 'Result'), h('pre', { tabindex: 0 }, asCode(p.output))],
          p.error && h('p', { role: 'alert' }, p.error),
        ]),
      ])
    }
  },
})

/** Asks a person to allow or deny an action before the agent runs it. */
export const FjordToolApproval = defineComponent({
  name: 'FjordToolApproval',
  props: {
    material, title: label, description: String, tool: String, input: unknown,
    state: { type: String as PropType<'pending' | 'approved' | 'denied'>, default: 'pending' }, busy: Boolean,
    approveLabel: { type: String, default: 'Approve' }, denyLabel: { type: String, default: 'Deny' }, onAlways: listener,
  },
  emits: { approve: () => true, deny: () => true },
  setup(p, { slots, emit }) {
    const id = useId()
    const button = (text: string, onClick: () => void, secondary = true) => h('button', {
      class: 'fj-button', type: 'button', 'data-variant': secondary ? 'secondary' : 'primary', disabled: p.busy,
      onClick,
    }, text)
    return () => {
      const description = slots.default?.() ?? p.description
      return h('div', {
        role: 'group', 'aria-labelledby': id, 'data-fjord-material': p.material, 'data-state': p.state, class: 'fj-approval fj-pane',
      }, [
        h('strong', { id }, p.title),
        description != null && h('div', description),
        p.tool && h('code', p.tool),
        p.input !== undefined && h('pre', { tabindex: 0 }, asCode(p.input)),
        p.state === 'pending'
          ? h('div', { class: 'fj-approval-actions' }, [
            button(p.denyLabel, () => emit('deny')), p.onAlways && button('Always allow', () => p.onAlways!()),
            button(p.approveLabel, () => emit('approve'), false),
          ])
          : h('p', { role: 'status' }, [glyph(p.state === 'approved' ? 'done' : 'denied'), p.state === 'approved' ? 'Approved' : 'Denied']),
      ])
    }
  },
})

/** A plan the agent works through, with one current step. */
export const FjordAgentSteps = defineComponent({
  name: 'FjordAgentSteps',
  props: { label, steps: { type: Array as PropType<readonly FjordAgentStep[]>, required: true } },
  setup(p) {
    const id = useId()
    return () => h('section', { class: 'fj-steps', 'aria-labelledby': id }, [
      h('header', [h('strong', { id }, p.label), h('small', p.steps.filter(s => s.state === 'done').length + ' of ' + p.steps.length + ' done')]),
      h('ol', p.steps.map(step => h('li', {
        key: step.id, 'data-state': step.state, 'aria-current': step.state === 'active' ? 'step' : undefined,
      }, [glyph(step.state === 'active' ? 'running' : step.state), h('div', [
        h('span', shimmer(step.state === 'active'), step.title),
        h('span', { class: 'fj-steps-state' }, stepLabels[step.state]),
        step.detail && h('small', step.detail),
      ])]))),
    ])
  },
})

/** Shows how much of the context window a conversation has used. */
export const FjordContextMeter = defineComponent({
  name: 'FjordContextMeter',
  props: { used: { type: Number, required: true }, limit: { type: Number, required: true }, label: { type: String, default: 'Context' } },
  setup(p) {
    return () => {
      const ratio = p.limit > 0 && Number.isFinite(p.used / p.limit) ? Math.min(1, Math.max(0, p.used / p.limit)) : 0
      const percent = Math.round(ratio * 100)
      const text = compact.format(Math.max(0, p.used) || 0) + ' of ' + compact.format(Math.max(0, p.limit) || 0) + ' tokens'
      return h('div', {
        role: 'meter', 'aria-label': p.label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': percent,
        'aria-valuetext': percent + '%, ' + text, class: 'fj-context', style: { '--fj-context': ratio },
        'data-level': ratio >= .95 ? 'full' : ratio >= .8 ? 'high' : 'ok',
      }, [h('span', { 'aria-hidden': 'true', class: 'fj-context-ring' }), h('span', { 'aria-hidden': 'true' }, percent + '%'),
        h('small', { 'aria-hidden': 'true' }, text)])
    }
  },
})

/** A transcript of one agent run: text, reasoning, tool calls, plans and approvals. */
export const FjordAgentRun = defineComponent({
  name: 'FjordAgentRun',
  props: {
    material, label, state: agentState, status: String, usage: Object as PropType<{ used: number; limit: number }>,
    parts: { type: Array as PropType<readonly FjordAgentPart[]>, required: true }, onStop: listener, onRetry: listener,
  },
  emits: { approve: (id: string) => typeof id === 'string', deny: (id: string) => typeof id === 'string' },
  setup(p, { emit }) {
    const id = useId()
    const log = ref<HTMLElement | null>(null)
    const list = ref<HTMLElement | null>(null)
    let pinned = true
    let last = 0
    let touched = -Infinity
    const touch = (e: Event) => { touched = e.timeStamp }
    const follow = () => { const node = log.value; if (node && pinned) node.scrollTop = node.scrollHeight }
    // Follow new output unless the reader has scrolled up to review earlier parts.
    onMounted(() => {
      follow()
      if (typeof ResizeObserver !== 'function' || !list.value) return
      const observer = new ResizeObserver(follow)
      observer.observe(list.value)
      onBeforeUnmount(() => observer.disconnect())
    })
    onUpdated(follow)
    return () => {
      const working = busy(p.state)
      const part = (x: FjordAgentPart): VNode | VNode[] => x.type === 'user' ? [h('strong', 'You'), h('div', x.text)] :
        x.type === 'text' ? h(FjordStreamingText, { text: x.text, streaming: x.streaming }) :
        x.type === 'reasoning' ? h(FjordReasoning, { streaming: x.streaming, seconds: x.seconds }, () => x.text) :
        x.type === 'tool' ? h(FjordToolCall, { name: x.name, state: x.state, summary: x.summary, input: x.input, output: x.output, error: x.error }) :
        x.type === 'steps' ? h(FjordAgentSteps, { label: x.label, steps: x.steps }) :
        h(FjordToolApproval, {
          title: x.title, description: x.description, tool: x.tool, input: x.input, state: x.state, material: 'solid',
          onApprove: () => emit('approve', x.id), onDeny: () => emit('deny', x.id),
        })
      return h('section', {
        'data-fjord-material': p.material, 'aria-labelledby': id, class: 'fj-agent fj-pane', 'data-state': p.state,
        onKeydown: (e: KeyboardEvent) => {
          if (working && p.onStop && e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); p.onStop() }
        },
      }, [
        h('header', [
          h('div', [h('strong', { id }, p.label), h(FjordAgentStatus, { state: p.state, label: p.status })]),
          p.usage && h(FjordContextMeter, { used: p.usage.used, limit: p.usage.limit }),
          working && p.onStop && h('button', { class: 'fj-button', type: 'button', 'data-variant': 'secondary', onClick: () => p.onStop!() }, 'Stop'),
        ]),
        h('div', {
          ref: log, class: 'fj-agent-log', role: 'log', 'aria-label': 'Agent activity', tabindex: 0, 'aria-busy': working || undefined,
          onWheel: touch, onTouchmove: touch, onKeydown: touch, onPointerdown: () => { touched = Infinity },
          onPointerup: touch, onPointercancel: touch,
          onScroll: (e: Event) => {
            // Replacing parts can clamp scrollTop, so only a reader's own scroll towards the start unpins.
            const node = e.currentTarget as HTMLElement
            if (node.scrollHeight - node.scrollTop - node.clientHeight < 32) pinned = true
            else if (node.scrollTop < last && e.timeStamp - touched < 1000) pinned = false
            last = node.scrollTop
          },
        }, h('div', { ref: list }, p.parts.map(x => h('div', { key: x.id, 'data-part': x.type }, part(x))))),
        (p.state === 'error' || p.state === 'stopped') && p.onRetry && h('div', { class: 'fj-agent-retry' }, [
          h('span', p.state === 'error' ? 'The agent could not finish.' : 'You stopped this run.'),
          h('button', { class: 'fj-button', type: 'button', 'data-variant': 'secondary', onClick: () => p.onRetry!() }, 'Retry'),
        ]),
      ])
    }
  },
})

const components = { FjordProvider, FjordButton, FjordField, FjordSelect, FjordSwitch, FjordTabs, FjordDialog,
  FjordAgentStatus, FjordStreamingText, FjordReasoning, FjordToolCall, FjordToolApproval, FjordAgentSteps, FjordContextMeter, FjordAgentRun }

export const FjordPlugin = {
  install(app: App) {
    for (const [name, component] of Object.entries(components)) app.component(name, component)
  },
}

export function fjordNuxtPlugin({ vueApp }: { vueApp: App }) {
  vueApp.use(FjordPlugin)
}
