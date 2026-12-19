import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { compile } from 'json-schema-to-typescript'

const backend = new URL('../../backend/', import.meta.url)
const outputDirectory = new URL('../src/types/schema/', import.meta.url)

const schema = execFileSync('uv', ['run', 'python', '-m', 'scripts.export_schema'], {
  cwd: backend,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
})

const types = await compile(JSON.parse(schema), 'Turnnotes', {
  additionalProperties: false,
  unreachableDefinitions: true,
  bannerComment: '// Generated from backend/app/schema by npm run generate:types. Do not edit.',
})

await mkdir(outputDirectory, { recursive: true })
await writeFile(new URL('index.ts', outputDirectory), types, 'utf8')
