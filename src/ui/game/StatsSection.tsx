import { StatRow } from './StatRow'

export interface RenderedStatRow {
  readonly label: string
  readonly value: string
}

interface StatsSectionProps {
  readonly title: string
  readonly left: readonly RenderedStatRow[]
  readonly right: readonly RenderedStatRow[]
  readonly highlight?: RenderedStatRow
}

export function StatsSection({ title, left, right, highlight }: StatsSectionProps) {
  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
      <h2 className="text-center text-xs font-semibold uppercase tracking-widest text-amber-200/80">
        {title}
      </h2>
      {highlight !== undefined ? (
        <div className="mt-2 flex items-baseline justify-center gap-2">
          <span className="text-xs uppercase tracking-wide text-zinc-500">
            {highlight.label}
          </span>
          <span className="text-sm font-semibold text-amber-200 tabular-nums">
            {highlight.value}
          </span>
        </div>
      ) : null}
      {right.length > 0 ? (
        <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
          <div className="flex flex-col gap-y-1">
            {left.map((row) => (
              <StatRow key={row.label} label={row.label} value={row.value} />
            ))}
          </div>
          <div className="flex flex-col gap-y-1">
            {right.map((row) => (
              <StatRow key={row.label} label={row.label} value={row.value} />
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-col gap-y-1">
          {left.map((row) => (
            <StatRow key={row.label} label={row.label} value={row.value} />
          ))}
        </div>
      )}
    </section>
  )
}