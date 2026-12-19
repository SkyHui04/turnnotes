export default function IconTooltip({ label }: { label: string }) {
  return <span className="icon-tooltip" aria-hidden="true">{label}</span>
}
