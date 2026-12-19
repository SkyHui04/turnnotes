import { useState } from 'react'

export function useWorkspaceOperation() {
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function run(label: string, operation: () => Promise<void>) {
    setError('')
    setNotice('')
    setBusy(label)
    try {
      await operation()
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === 'AbortError')) {
        setError(reason instanceof Error ? reason.message : String(reason))
      }
    } finally {
      setBusy('')
    }
  }

  return { busy, error, notice, setError, setNotice, run }
}
