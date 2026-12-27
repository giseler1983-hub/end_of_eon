import Decimal from 'break_eternity.js'
import { expToNextLevel } from '@/engine/math/formulas'
import { useGameStore } from '@/store/gameStore'
import { formatDecimal } from '../format'

export function ExperienceBar() {
  const snapshot = useGameStore((state) => state.snapshot)

  if (snapshot === null) {
    return <footer className="h-12 shrink-0 border-t border-zinc-800 bg-zinc-950" />
  }

  const level = snapshot.player.level
  const required = expToNextLevel(level)
  const current = new Decimal(snapshot.player.exp)
  const rawRatio = required.gt(0) ? current.div(required).mul(100).toNumber() : 0
  const percent = Math.max(0, Math.min(100, Number.isFinite(rawRatio) ? rawRatio : 0))

  return (
    <footer className="flex h-12 shrink-0 items-center gap-4 border-t border-zinc-800 bg-zinc-950 px-4">
      <span className="shrink-0 text-xs font-semibold uppercase tracking-widest text-amber-200">
        Уровень {level}
      </span>
      <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-zinc-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-300"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="shrink-0 text-xs text-zinc-400">
        {formatDecimal(snapshot.player.exp)} / {formatDecimal(required.toString())} ·{' '}
        {Math.floor(percent)}%
      </span>
    </footer>
  )
}