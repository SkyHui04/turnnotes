import { lazy, Suspense } from 'react'

const SegmentPreview = lazy(() => import('./SegmentPreview'))

export default function SegmentText({ source, markdown }: { source: string; markdown: boolean }) {
  return markdown ? <Suspense fallback={source}><SegmentPreview source={source} /></Suspense> : source
}
