import { useState } from 'react'
import { Map, ScrollText } from 'lucide-react'
import Decimal from 'break_eternity.js'
import { STARTER_ENEMY } from '@/engine/data/enemies'
import { enemyMaxHp } from '@/engine/math/formulas'
import { useGameStore } from '@/store/gameStore'
import type { WorldPanelTab } from '@/store/gameStore'
import { formatDecimal } from '../format'
import { ControlBar } from '../ControlBar'
import { PanelPlaceholder } from './PanelPlaceholder'
import { TabBar } from './TabBar'
import type { TabDef } from './TabBar'

const WORLD_TABS: readonly TabDef<WorldPanelTab>[] = [
  { id: 'location', label: 'Текущая локация' },
  { id: 'actMap', label: 'Карта акта' },
  { id: 'actList', label: 'Список актов' },
]

function ArenaView() {
  const snapshot = useGameStore((state) => state.snapshot)

  if (snapshot === null) {
    return null
  }

  const enemyMaxHpValue = enemyMaxHp(
    STARTER_ENEMY,
    new Decimal(snapshot.statistics.monstersKilled),
  )
  const currentHp = new Decimal(snapshot.enemyHp)
  const rawRatio = enemyMaxHpValue.gt(0) ? currentHp.div(enemyMaxHpValue).mul(100).toNumber() : 0
  const hpPercent = Math.max(0, Math.min(100, Number.isFinite(rawRatio) ? rawRatio : 0))

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 rounded-lg border border-zinc-800 bg-zinc-900/40 p-6">
        <div className="text-xs uppercase tracking-widest text-zinc-500">
          Тренировочный манекен
        </div>
        <div className="text-lg font-semibold text-zinc-100">{STARTER_ENEMY.name}</div>
        <div className="w-full max-w-md">
          <div className="h-3 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-red-800 to-red-500"
              style={{ width: `${hpPercent}%` }}
            />
          </div>
          <div className="mt-1 text-center text-xs text-zinc-400">
            {formatDecimal(snapshot.enemyHp)} / {formatDecimal(enemyMaxHpValue.toString())}
          </div>
        </div>
        <div className="text-xs text-zinc-500">
          Убийства: {formatDecimal(snapshot.statistics.monstersKilled)}
        </div>
      </div>
      <ControlBar />
    </div>
  )
}

export function WorldPanel() {
  const [tab, setTab] = useState<WorldPanelTab>('location')

  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <TabBar tabs={WORLD_TABS} active={tab} onSelect={setTab} />
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {tab === 'location' ? (
          <ArenaView />
        ) : tab === 'actMap' ? (
          <PanelPlaceholder
            icon={Map}
            title="Карта акта"
            text="Карта акта появится позже."
          />
        ) : (
          <PanelPlaceholder
            icon={ScrollText}
            title="Список актов"
            text="Список актов появится позже."
          />
        )}
      </div>
    </section>
  )
}