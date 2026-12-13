import type { MaterialProps } from './material.js'
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

export type RichTextEditorProps = MaterialProps & {
  label: ReactNode
  name?: string
  id?: string
  className?: string
  description?: ReactNode
  error?: ReactNode
  placeholder?: string
  /** A limited HTML fragment. No attributes or embedded media are retained. */
  value?: string
  defaultValue?: string
  onChange?: (html: string) => void
  disabled?: boolean
  readOnly?: boolean
}

const tools = [
  ['bold', 'Bold', 'B'], ['italic', 'Italic', 'I'], ['underline', 'Underline', 'U'],
  ['insertUnorderedList', 'Bulleted list', 'Bulleted list'], ['insertOrderedList', 'Numbered list', 'Numbered list'],
] as const
const tags = new Map(Object.entries({
  p:'p', div:'p', br:'br', b:'strong', strong:'strong', i:'em', em:'em', u:'u',
  ol:'ol', ul:'ul', li:'li',
}))

// Parse incoming HTML only in an inert template. Construct fresh nodes for
// both directions so no imported attributes or unknown elements reach output.
function copyContents(source: Node, target: Node, doc: Document, depth = 0) {
  for (const child of source.childNodes) {
    if (child.nodeType === 3) {
      target.appendChild(doc.createTextNode(child.nodeValue ?? ''))
      continue
    }
    if (child.nodeType !== 1 || depth > 64) continue
    const name = (child as Element).localName
    if (['script', 'style', 'template', 'svg', 'math', 'iframe', 'object', 'noscript'].includes(name)) continue
    const tag = tags.get(name)
    const node = tag ? target.appendChild(doc.createElement(tag)) : target
    copyContents(child, node, doc, depth + 1)
    // Native list commands can leave a list inside a paragraph. Lift it
    // so loading the submitted fragment doesn't synthesize empty paragraphs.
    if (tag === 'p' && (node as Element).querySelector(':scope > :is(ul,ol,p)')) {
      let paragraph: HTMLParagraphElement | null = null
      for (const part of Array.from(node.childNodes)) {
        if (['P','UL','OL'].includes(part.nodeName)) {
          target.appendChild(part)
          paragraph = null
        } else {
          paragraph ??= target.appendChild(doc.createElement('p'))
          paragraph.appendChild(part)
        }
      }
      target.removeChild(node)
    }
  }
}

function serialize(box: HTMLElement) {
  if (!box.textContent) return ''
  const copy = box.ownerDocument.createElement('div')
  copyContents(box, copy, box.ownerDocument)
  return copy.innerHTML
}

export function RichTextEditor({
  material, label, id, name, className, description, error, placeholder, value,
  defaultValue = '', onChange, disabled = false, readOnly = false,
}: RichTextEditorProps) {
  const generated = useId()
  const key = id ?? generated
  const box = useRef<HTMLDivElement>(null)
  const hidden = useRef<HTMLInputElement>(null)
  const toolbar = useRef<HTMLDivElement>(null)
  const lastRange = useRef<Range | null>(null)
  const composing = useRef(false)
  const locked = disabled || readOnly
  const [current, setCurrent] = useState(0)
  const [active, setActive] = useState<string[]>([])
  const [html, setHtml] = useState<string | null>(null)
  const described = [description && key+'-help', error && key+'-error'].filter(Boolean).join(' ')

  function replace(source: string) {
    const node = box.current!
    const doc = node.ownerDocument
    const parsed = doc.createElement('template')
    parsed.innerHTML = source
    const safe = doc.createDocumentFragment()
    copyContents(parsed.content, safe, doc)
    node.replaceChildren(safe)
    lastRange.current = null
    setActive([])
    setHtml(serialize(node))
  }

  useLayoutEffect(() => {
    if (html === null) replace(value ?? defaultValue)
    else if (!composing.current && value !== undefined && value !== html) replace(value)
  }, [value, html, defaultValue])

  useEffect(() => {
    const node = box.current!
    const form = node.closest('form')
    function reset(event: Event) {
      queueMicrotask(() => {
        if (!event.defaultPrevented && box.current === node) replace(value ?? defaultValue)
      })
    }
    form?.addEventListener('reset', reset)
    return () => form?.removeEventListener('reset', reset)
  }, [defaultValue, value])

  function bookmark() {
    const node = box.current
    const doc = node?.ownerDocument
    const selection = doc?.getSelection()
    if (!node || !doc || !selection?.rangeCount) return
    const range = selection.getRangeAt(0)
    if (!node.contains(range.commonAncestorContainer)) return
    lastRange.current = range.cloneRange()
    const next = tools.filter(([command]) => doc.queryCommandState?.(command)).map(([command]) => command)
    setActive(old => old.join() === next.join() ? old : next)
  }

  useEffect(() => {
    const doc = box.current!.ownerDocument
    doc.addEventListener('selectionchange', bookmark)
    return () => doc.removeEventListener('selectionchange', bookmark)
  }, [])

  function publish() {
    if (locked || composing.current) return
    const node = box.current!
    const next = serialize(node)
    if (hidden.current && hidden.current.value !== next) {
      hidden.current.value = next
      setHtml(next)
      onChange?.(next)
    }
    bookmark()
  }

  function run(command: string, text?: string) {
    const node = box.current
    if (!node || locked || composing.current) return
    const doc = node.ownerDocument
    const selection = doc.getSelection()
    if (!selection) return
    const saved = lastRange.current
    node.focus({preventScroll:true})
    if (saved && node.contains(saved.commonAncestorContainer)) {
      selection.removeAllRanges()
      selection.addRange(saved)
    } else if (!selection.rangeCount || !node.contains(selection.getRangeAt(0).commonAncestorContainer)) {
      selection.selectAllChildren(node)
      selection.collapseToEnd()
    }
    // Native editing preserves the browser's undo history and caret formatting.
    if (typeof doc.execCommand === 'function') doc.execCommand(command, false, text)
    else if (command === 'insertText' && selection.rangeCount) {
      const range = selection.getRangeAt(0)
      range.deleteContents()
      const inserted = doc.createTextNode(text ?? '')
      range.insertNode(inserted)
      selection.collapse(inserted, inserted.length)
    }
    publish()
  }

  return <div data-fjord-material={material} className={['fj-field fj-editor', className].filter(Boolean).join(' ')}>
    <span id={key+'-label'}>{label}</span>
    {description && <span id={key+'-help'}>{description}</span>}
    <div className="fj-editor-frame fj-pane" data-invalid={!!error}>
      {!readOnly && <div ref={toolbar} role="toolbar" aria-label="Formatting" onKeyDown={event => {
        const step = event.currentTarget.matches(':dir(rtl)') ? -1 : 1
        const target = { ArrowRight:(current+tools.length+step)%tools.length, ArrowLeft:(current+tools.length-step)%tools.length,
          Home:0, End:tools.length-1 }[event.key]
        if (typeof target !== 'number') return
        event.preventDefault()
        toolbar.current?.querySelectorAll('button')[target]?.focus()
      }}>
        {tools.map(([command,title,glyph], index) => <button key={command} type="button"
          aria-label={title} title={title} disabled={locked} tabIndex={index === current ? 0 : -1}
          aria-pressed={active.includes(command)} aria-controls={key} data-format={command}
          onFocus={() => setCurrent(index)} onMouseDown={event => {event.preventDefault(); bookmark()}}
          onClick={() => run(command)}>{glyph}</button>)}
      </div>}
      <div ref={box} id={key} role="textbox" contentEditable={!locked} aria-multiline="true"
        tabIndex={disabled ? -1 : 0} aria-labelledby={key+'-label'} aria-describedby={described || undefined}
        aria-disabled={disabled} aria-readonly={readOnly} aria-invalid={!!error}
        aria-placeholder={placeholder} data-placeholder={placeholder} data-empty={!html}
        onInput={publish} onBlur={bookmark}
        onCompositionStart={() => {composing.current = true}}
        onCompositionEnd={() => {composing.current = false; publish()}}
        onDrop={event => event.preventDefault()}
        onPaste={event => {
          if (locked) return
          event.preventDefault()
          const text = event.clipboardData.getData('text/plain')
          if (text) { bookmark(); run('insertText', text) }
        }}
        onKeyDown={event => {
          if (locked || event.nativeEvent.isComposing || event.altKey || event.shiftKey || !(event.ctrlKey || event.metaKey)) return
          const tool = tools.slice(0,3).find(([, , glyph]) => glyph === event.key.toUpperCase())
          if (tool) { event.preventDefault(); bookmark(); run(tool[0]) }
        }}/>
    </div>
    <input type="hidden" ref={hidden} name={name} disabled={disabled} value={html ?? ''} />
    {error && <span id={key+'-error'} role="alert">{error}</span>}
  </div>
}
