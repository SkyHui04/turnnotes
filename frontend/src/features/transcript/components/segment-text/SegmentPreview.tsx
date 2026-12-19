import { Fragment, memo, type ReactNode } from 'react'
import { markdownRuns } from '../../model/transcriptMarkdown'

export default memo(function SegmentPreview({ source }: { source: string }) {
  return <>{markdownRuns(source).map((run, index) => {
    let text: ReactNode = run.text
    if (run.italic) text = <em>{text}</em>
    if (run.bold) text = <strong>{text}</strong>
    if (run.underline) text = <u>{text}</u>
    return <Fragment key={index}>{text}</Fragment>
  })}</>
})
