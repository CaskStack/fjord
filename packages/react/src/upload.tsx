import type { MaterialProps } from './material.js'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

export type FileUploadProps = MaterialProps & {
  label: ReactNode
  name?: string
  id?: string
  className?: string
  accept?: string
  multiple?: boolean
  maxFiles?: number
  /** Maximum bytes per file. Validate again at the destination. */
  maxSize?: number
  required?: boolean
  disabled?: boolean
  description?: string
  error?: string
  onChange?: (files: File[]) => void
  /** Optional application transport. Progress is a percentage from 0 to 100. */
  onUpload?: (files: File[], context: {
    signal: AbortSignal
    onProgress: (percent: number) => void
  }) => Promise<void>
}

function accepts(file: File, accept: string) {
  const kinds = accept.toLowerCase().split(',').map(item => item.trim()).filter(Boolean)
  return !kinds.length || kinds.some(kind => {
    if (kind.startsWith('.')) return file.name.toLowerCase().endsWith(kind)
    if (kind.endsWith('/*')) return file.type.toLowerCase().startsWith(kind.slice(0, -1))
    return file.type.toLowerCase() === kind
  })
}

function size(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KiB'
  return (bytes / 1048576).toFixed(1) + ' MiB'
}

// Never let the displayed list diverge from what a native form will submit.
function synchronize(input: HTMLInputElement, files: File[]) {
  if (!files.length) {
    input.value = ''
    return true
  }
  if (input.files?.length === files.length && files.every((f, i) => input.files?.[i] === f)) return true
  const Transfer = input.ownerDocument.defaultView?.DataTransfer
  if (Transfer) {
    try {
      const transfer = new Transfer()
      for (const file of files) transfer.items.add(file)
      input.files = transfer.files
      if (input.files?.length === files.length) return true
    } catch {
      // Some browsers only support choosing the whole batch in the picker.
    }
  }
  input.value = ''
  return false
}

export function FileUpload({
  material, label, name, id, className, accept = '', multiple = false, maxFiles = Infinity,
  maxSize = Infinity, required, disabled, description, error, onChange, onUpload,
}: FileUploadProps) {
  const generated = useId()
  const key = id ?? generated
  const input = useRef<HTMLInputElement>(null)
  const request = useRef<AbortController | null>(null)
  const [files, setFiles] = useState<File[]>([])
  const [dragging, setDragging] = useState(false)
  const [problem, setProblem] = useState('')
  const [status, setStatus] = useState('')
  const [progress, setProgress] = useState<number | null>(null)
  const busy = progress !== null
  const limit = multiple ? maxFiles : 1
  const message = problem || error
  const describedBy = [key + '-help', message && key + '-error'].filter(Boolean).join(' ')

  function stop() {
    request.current?.abort()
    request.current = null
    setProgress(null)
  }

  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    const field = input.current
    const form = field?.form
    if (!form) return
    function reset(event: Event) {
      queueMicrotask(() => {
        if (event.defaultPrevented || !input.current) return
        stop()
        setProblem('')
        setStatus('')
        setFiles([])
        onChange?.([])
      })
    }
    form.addEventListener('reset', reset)
    return () => form.removeEventListener('reset', reset)
  }, [onChange])

  function commit(next: File[], issue = '') {
    if (!input.current) return
    if (!synchronize(input.current, next)) {
      next = []
      issue = 'Choose all files together using the file picker.'
    }
    setProblem(issue)
    if (next === files) return
    setFiles(next)
    setStatus(next.length === 1 ? '1 file selected' : next.length + ' files selected')
    onChange?.([...next])
  }

  function choose(batch: File[]) {
    if (!batch.length || busy || disabled) return
    const next = multiple ? [...files, ...batch] : batch
    if (next.length > limit) return commit(files, 'Choose at most ' + limit + (limit === 1 ? ' file.' : ' files.'))
    for (const file of batch) {
      if (!accepts(file, accept)) return commit(files, file.name + ' is not an accepted file type.')
      if (file.size > maxSize) return commit(files, file.name + ' exceeds ' + size(maxSize) + '.')
    }
    commit(next)
  }

  async function upload() {
    if (!onUpload || !files.length || request.current) return
    const controller = new AbortController()
    request.current = controller
    const { signal } = controller
    setProblem('')
    setStatus('Uploading…')
    setProgress(0)
    try {
      await onUpload([...files], {
        signal,
        onProgress(value) {
          if (!signal.aborted && request.current === controller && Number.isFinite(value)) {
            setProgress(Math.max(0, Math.min(100, value)))
          }
        },
      })
      if (!signal.aborted) setStatus('Upload complete.')
    } catch {
      if (!signal.aborted) {
        setStatus('')
        setProblem('Upload failed. Try again.')
      }
    } finally {
      if (request.current === controller) {
        request.current = null
        if (!signal.aborted) setProgress(null)
      }
    }
  }

  return <div data-fjord-material={material} className={['fj-field', 'fj-upload', className].filter(Boolean).join(' ')}>
    <label htmlFor={key}>{label}</label>
    <span id={key + '-help'}>{description || 'Choose files or drop them here.'}
      {accept && ' Accepted: ' + accept + '.'}
      {Number.isFinite(maxSize) && ' Up to ' + size(maxSize) + ' each.'}
      {multiple && Number.isFinite(limit) && ' Maximum ' + limit + ' files.'}
    </span>
    <div className="fj-upload-zone fj-pane" data-dragging={dragging}
      onDragOver={event => { event.preventDefault(); if (!busy && !disabled) setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={event => {
        event.preventDefault()
        setDragging(false)
        choose(Array.from(event.dataTransfer.files))
      }}>
      <input ref={input} type="file" id={key} name={name} multiple={multiple} accept={accept || undefined}
        required={required} disabled={disabled || busy} aria-describedby={describedBy}
        aria-invalid={message ? true : undefined}
        onChange={event => choose(Array.from(event.currentTarget.files ?? []))} />
    </div>
    {files.length > 0 && <ul>
      {files.map((file, index) => <li key={index}>
        <span>{file.name} · {size(file.size)}</span>
        <button type="button" disabled={disabled || busy} aria-label={'Remove ' + file.name}
          onClick={() => {
            commit(files.filter((_, i) => index !== i))
            input.current?.focus()
          }}>Remove</button>
      </li>)}
    </ul>}
    {busy && <progress aria-label="Upload progress" max={100} value={progress} />}
    <span role="status">{status}</span>
    {message && <span id={key + '-error'} role="alert">{message}</span>}
    {busy ? <button type="button" className="fj-button" data-variant="secondary"
      onClick={() => { stop(); setStatus('Upload cancelled.') }}>Cancel upload</button> :
      onUpload && <button type="button" className="fj-button" disabled={disabled || !files.length}
        onClick={upload}>Upload files</button>}
  </div>
}
