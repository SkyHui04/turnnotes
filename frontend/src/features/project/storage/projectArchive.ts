import { strFromU8, strToU8, unzip, zip } from 'fflate'
import { downloadFile } from '@/shared/lib/downloadFile'
import { isRecord } from '@/shared/lib/isRecord'
import { metadataFields, readTranscript, toTranscript } from '@/features/transcript/model/transcript'
import { blankProject, type Project } from '../model/project'

const manifestName = 'project.json'
const transcriptName = 'transcript.json'
const whisperName = 'whisper.json'
type ArchiveFiles = Record<string, Uint8Array>

export async function saveProject(project: Project) {
  const transcript = toTranscript(project.transcript)
  const manifest = {
    version: 1,
    transcript: transcriptName,
    whisper: project.whisper && { path: whisperName, name: project.whisper.name },
    media: project.media,
    metadataColumns: project.metadataColumns,
    draftSettings: project.draftSettings,
  }
  const encode = (value: unknown) => strToU8(JSON.stringify(value, null, 2))
  const files: Record<string, Uint8Array> = { [manifestName]: encode(manifest), [transcriptName]: encode(transcript) }
  if (project.whisper) files[whisperName] = encode(project.whisper.data)
  const archive = await new Promise<Uint8Array<ArrayBufferLike>>((resolve, reject) => {
    zip(files, (error, data) => error ? reject(error) : resolve(data))
  })
  downloadFile(new Blob([new Uint8Array(archive)], { type: 'application/zip' }), 'turnnotes-project.zip')
}

export async function readProject(file: File): Promise<Project> {
  if (file.name.toLowerCase().endsWith('.json')) {
    const data: unknown = JSON.parse(await file.text())
    return readStandaloneTranscript(data)
  }
  return readArchivedProject(await unzipProject(file))
}

function readStandaloneTranscript(data: unknown): Project {
  const transcript = readTranscript(isRecord(data) && !Object.hasOwn(data, 'segments') && Array.isArray(data.rows)
    ? { speakers: data.speakers, segments: data.rows }
    : data)
  return { ...blankProject(), transcript, metadataColumns: metadataFields(transcript.rows) }
}

async function unzipProject(file: File): Promise<ArchiveFiles> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  return new Promise((resolve, reject) => {
    unzip(bytes, { filter: ({ name }) => [manifestName, transcriptName, whisperName].includes(name) },
      (error, data) => error ? reject(error) : resolve(data))
  })
}

function readEntry(files: ArchiveFiles, name: string): unknown {
  if (!Object.hasOwn(files, name)) throw new Error(`The project is missing ${name}.`)
  return JSON.parse(strFromU8(files[name]))
}

function readArchivedProject(files: ArchiveFiles): Project {
  const manifest = readEntry(files, manifestName)
  if (!isRecord(manifest) || manifest.version !== 1 || manifest.transcript !== transcriptName) {
    throw new Error('This is not a supported Turnnotes project.')
  }

  const project = blankProject()
  project.transcript = readTranscript(readEntry(files, transcriptName))
  project.metadataColumns = Array.isArray(manifest.metadataColumns)
    ? [...new Set(manifest.metadataColumns.filter((column): column is string => typeof column === 'string' && !!column))]
    : metadataFields(project.transcript.rows)
  const whisper = readWhisperReference(manifest.whisper, files)
  const media = readMediaReference(manifest.media)
  if (whisper) project.whisper = whisper
  if (media) project.media = media
  project.draftSettings = readDraftSettings(manifest.draftSettings) ?? project.draftSettings
  return project
}

function readWhisperReference(reference: unknown, files: ArchiveFiles): Project['whisper'] {
  if (reference === undefined) return undefined
  if (!isRecord(reference) || reference.path !== whisperName || typeof reference.name !== 'string') {
    throw new Error('The project has an invalid Whisper file reference.')
  }
  return { name: reference.name, data: readEntry(files, whisperName) }
}

function readMediaReference(reference: unknown): Project['media'] {
  if (!isRecord(reference) || typeof reference.id !== 'string' || typeof reference.name !== 'string') return undefined
  return {
    id: reference.id,
    name: reference.name,
    path: typeof reference.path === 'string' ? reference.path : undefined,
  }
}

function readDraftSettings(settings: unknown): Project['draftSettings'] | undefined {
  if (!isRecord(settings) || (settings.notation !== 'plain' && settings.notation !== 'jts')) return undefined
  const config = Object.fromEntries(Object.entries(isRecord(settings.jts_config) ? settings.jts_config : {})
    .filter(([, value]) => typeof value === 'number' && Number.isFinite(value)))
  return { notation: settings.notation, jts_config: config }
}
