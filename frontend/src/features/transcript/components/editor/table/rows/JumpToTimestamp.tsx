import { LocateFixed } from 'lucide-react'
import IconButton from '@/shared/ui/IconButton'

export default function JumpToTimestamp({ onJump }: { onJump: () => void }) {
  return (
    <IconButton label="Jump to timestamp" onClick={onJump}>
      <LocateFixed size={18} aria-hidden="true" />
    </IconButton>
  )
}
