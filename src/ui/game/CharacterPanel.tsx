import { useState } from 'react'
import { ArrowLeft, Sparkles, User, Zap } from 'lucide-react'
import { getHeroClass } from '@/engine/data/classes'
import type { EngineStatus } from '@/engine/types/protocol'
import type { UiSnapshot } from '@/engine/types/snapshot'
import { useGameStore } from '@/store/gameStore'
import type { CharacterPanelTab } from '@/store/gameStore'
import { formatDecimal, formatDuration, formatPercent, formatRate } from '../format'
import { CLASS_ICONS } from '../heroIcons'
import {
  ATTACK_STAT_ROWS,
  CHARACTER_STATISTICS_ROWS,
  DEFENSE_STAT_ROWS,
  PRIMARY_STAT_ROWS,
} from './characterStats'
import type { StatRowDef, StatisticRowKey } from './characterStats'
import { PanelPlaceholder } from './PanelPlaceholder'
import { StatCard } from './StatCard'
import { StatsSection } from './StatsSection'
import type { RenderedStatRow } from './StatsSection'
import { TabBar } from './TabBar'
import type { TabDef } from './TabBar'

const CHARACTER_TABS: readonly TabDef<CharacterPanelTab>[] = [
  { id: 'info', label: 'Информация' },
  { id: 'activeSkills', label: 'Активные умения' },
  { id: 'passiveSkills', label: 'Пассивные умения' },
]

interface CharacterInfoProps {
  readonly snapshot: UiSnapshot
  readonly status: EngineStatus
}

function resolveStatRowValue(row: StatRowDef, snapshot: UiSnapshot): string {
  switch (row.format) {
    case 'decimal':
      return formatDecimal(snapshot.stats.decimal[row.key])
    case 'percent':
      return formatPercent(snapshot.stats.percent[row.key])
    case 'rate':
      return formatRate(snapshot.stats.rate[row.key])
    case 'vital':
      return row.key === 'health'
        ? `${formatDecimal(snapshot.player.hp)} / ${formatDecimal(snapshot.player.hpMax)}`
        : `${formatDecimal(snapshot.player.mp)} / ${formatDecimal(snapshot.player.mpMax)}`
  }
}

function resolveStatisticValue(key: StatisticRowKey, snapshot: UiSnapshot): string {
  switch (key) {
    case 'monstersKilled':
      return formatDecimal(snapshot.statistics.monstersKilled)
    case 'highestDamageDealt':
      return formatDecimal(snapshot.statistics.highestDamageDealt)
    case 'highestDamageTaken':
      return formatDecimal(snapshot.statistics.highestDamageTaken)
    case 'locationsCleared':
      return String(snapshot.statistics.locationsCleared)
  }
}

function toRenderedRows(rows: readonly StatRowDef[], snapshot: UiSnapshot): RenderedStatRow[] {
  return rows.map((row) => ({ label: row.label, value: resolveStatRowValue(row, snapshot) }))
}

function CharacterInfo({ snapshot, status }: CharacterInfoProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-2">
        <StatCard label="Статус" value={status === 'running' ? 'Работает' : 'Пауза'} />
        <StatCard label="Время" value={formatDuration(snapshot.elapsedSeconds)} />
        <StatCard label="Золото" value={formatDecimal(snapshot.player.gold)} />
      </div>

      <StatsSection
        title="Основные характеристики"
        left={toRenderedRows(PRIMARY_STAT_ROWS.left, snapshot)}
        right={toRenderedRows(PRIMARY_STAT_ROWS.right, snapshot)}
      />
      <StatsSection
        title="Характеристики атаки"
        left={toRenderedRows(ATTACK_STAT_ROWS.left, snapshot)}
        right={toRenderedRows(ATTACK_STAT_ROWS.right, snapshot)}
        highlight={{
          label: 'Урон (общий)',
          value: formatDecimal(snapshot.stats.decimal.totalDamage),
        }}
      />
      <StatsSection
        title="Характеристики защиты"
        left={toRenderedRows(DEFENSE_STAT_ROWS.left, snapshot)}
        right={toRenderedRows(DEFENSE_STAT_ROWS.right, snapshot)}
      />
      <StatsSection
        title="Статистика персонажа"
        left={CHARACTER_STATISTICS_ROWS.map((row) => ({
          label: row.label,
          value: resolveStatisticValue(row.key, snapshot),
        }))}
        right={[]}
      />
    </div>
  )
}

export function CharacterPanel() {
  const snapshot = useGameStore((state) => state.snapshot)
  const status = useGameStore((state) => state.status)
  const exitToHeroSelect = useGameStore((state) => state.exitToHeroSelect)
  const [tab, setTab] = useState<CharacterPanelTab>('info')

  if (snapshot === null) {
    return null
  }

  const heroClass = getHeroClass(snapshot.classId)
  const ClassIcon = CLASS_ICONS[heroClass.iconName] ?? User

  return (
    <aside className="flex w-[24%] min-w-[300px] flex-col border-r border-zinc-800 bg-zinc-950">
      <header className="flex items-center justify-between gap-3 border-b border-zinc-800 p-4">
        <h1 className="min-w-0 truncate text-2xl font-bold text-zinc-100">
          {snapshot.heroName}
        </h1>
        <button
          type="button"
          onClick={exitToHeroSelect}
          className="inline-flex shrink-0 items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-400 transition-colors hover:border-amber-500/60 hover:text-amber-200"
        >
          <ArrowLeft size={14} />
          К выбору героя
        </button>
      </header>

      <div className="flex items-center gap-3 border-b border-zinc-800 p-4">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-zinc-800 bg-zinc-950"
          style={{ color: heroClass.accentColor }}
        >
          <ClassIcon size={20} />
        </span>
        <div className="min-w-0">
          <div
            className="truncate text-sm font-semibold"
            style={{ color: heroClass.accentColor }}
          >
            {heroClass.name}
          </div>
          <div className="text-xs text-zinc-500">Уровень {snapshot.player.level}</div>
        </div>
      </div>

      <TabBar tabs={CHARACTER_TABS} active={tab} onSelect={setTab} />

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {tab === 'info' ? (
          <CharacterInfo snapshot={snapshot} status={status} />
        ) : tab === 'activeSkills' ? (
          <PanelPlaceholder
            icon={Sparkles}
            title="Активные умения"
            text="Список активных умений появится позже."
          />
        ) : (
          <PanelPlaceholder
            icon={Zap}
            title="Пассивные умения"
            text="Дерево пассивных умений появится позже."
          />
        )}
      </div>
    </aside>
  )
}