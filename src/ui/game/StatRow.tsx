interface StatRowProps {
  readonly label: string
  readonly value: string
}

export function StatRow({ label, value }: StatRowProps) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-xs uppercase tracking-wide text-zinc-500">{label}</span>
      <span className="text-xs font-medium text-zinc-200 tabular-nums">{value}</span>
    </div>
  )
}