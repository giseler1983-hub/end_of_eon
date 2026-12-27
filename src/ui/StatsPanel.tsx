import { useGameStore } from '@/store/gameStore'
import { formatDecimal, formatDuration } from './format'

interface StatCardProps {
  readonly label: string
  readonly value: string
}

function StatCard({ label, value }: StatCardProps) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-3">
      <div className="text-xs uppercase tracking-wide text-zinc-500">{label}</div>
      <div className="mt-1 text-lg font-semibold text-zinc-100">{value}</div>
    </div>
  )
}

export function StatsPanel() {
  const snapshot = useGameStore((state) => state.snapshot)
  const status = useGameStore((state) => state.status)

  if (snapshot === null) {
    return <p className="text-sm text-zinc-400">Движок запускается…</p>
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <StatCard label="Статус" value={status === 'running' ? 'Работает' : 'Пауза'} />
      <StatCard label="Время" value={formatDuration(snapshot.elapsedSeconds)} />
      <StatCard label="Уровень" value={String(snapshot.player.level)} />
      <StatCard label="Опыт" value={formatDecimal(snapshot.player.exp)} />
      <StatCard label="Золото" value={formatDecimal(snapshot.player.gold)} />
      <StatCard label="Убийства" value={String(snapshot.kills)} />
      <StatCard label="HP врага" value={formatDecimal(snapshot.enemyHp)} />
    </div>
  )
}