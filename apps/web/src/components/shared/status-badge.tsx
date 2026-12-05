type StatusTone = "green" | "amber" | "red" | "blue" | "violet" | "neutral"

export function StatusBadge({ label, tone = "neutral" }: { label: string; tone?: StatusTone }) {
  return <span className={`badge badge-${tone}`}><i aria-hidden="true" />{label}</span>
}
