import { useId, useRef, useState } from 'react'

type Props = {
  label: string
  accept: string
  fileType: string
  onFile: (file: File) => void
}

export default function FilePicker({ label, accept, fileType, onFile }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const hintId = useId()
  const errorId = useId()
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  function receive(files: FileList) {
    const file = files[0]
    if (files.length !== 1 || !file) {
      setError('Choose one file at a time.')
      return
    }

    const name = file.name.toLowerCase()
    const type = file.type.toLowerCase()
    const accepted = accept.split(',').some((rule) => {
      if (rule.startsWith('.')) return name.endsWith(rule)
      if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1))
      return type === rule
    })
    if (!accepted) {
      setError(`Choose ${fileType}.`)
      return
    }

    setError('')
    onFile(file)
  }

  return (
    <div className="min-w-0">
      <div className="file-picker file-button" data-dragging={dragging} onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return
        event.preventDefault()
        const enabled = !input.current?.matches(':disabled')
        event.dataTransfer.dropEffect = enabled ? 'copy' : 'none'
        setDragging(enabled)
      }} onDragLeave={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          setDragging(false)
        }
      }} onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        if (event.dataTransfer.files.length && !input.current?.matches(':disabled')) receive(event.dataTransfer.files)
      }}>
        <span className="pointer-events-none" aria-hidden="true">{label}</span>
        <p id={hintId} className="pointer-events-none text-xs">or drag and drop here</p>
        <input ref={input} type="file" accept={accept} aria-label={label}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId} onChange={(event) => {
            const { files } = event.currentTarget
            if (files?.length) receive(files)
            event.currentTarget.value = ''
          }} />
      </div>
      {error && <p id={errorId} className="mt-1 text-red-700" role="alert">{error}</p>}
    </div>
  )
}
