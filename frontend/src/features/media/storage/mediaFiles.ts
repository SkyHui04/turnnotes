import { get } from 'idb-keyval'
export type MediaReference = { id: string; name: string; path?: string }

type MediaHandle = FileSystemFileHandle & {
  queryPermission?: (options: { mode: 'read' }) => Promise<PermissionState>
}

const mediaTypes = {
  'audio/*': ['.wav', '.mp3', '.m4a', '.ogg', '.flac', '.aac', '.opus', '.aiff', '.aif', '.wma'],
  'video/*': ['.mp4', '.webm', '.mov', '.m4v', '.ogv', '.mkv', '.avi', '.wmv', '.mpeg', '.mpg'],
}
export const mediaAccept = Object.entries(mediaTypes).flatMap(([type, extensions]) => [type, ...extensions]).join(',')

export async function restoreMedia(reference: MediaReference): Promise<File | null> {
  try {
    const handle = await get<MediaHandle>(`turnnotes-media:${reference.id}`)
    if (!handle || (handle.queryPermission && await handle.queryPermission({ mode: 'read' }) !== 'granted')) return null
    return await handle.getFile()
  } catch {
    return null
  }
}
