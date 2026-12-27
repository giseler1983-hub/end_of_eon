import { BALANCE } from '../data/balance'
import { Decimal } from '../math/decimal'
import { tickCombat } from '../systems/combat'
import type { GameState } from '../types/game'

export interface OfflineReward {
  readonly simulatedSeconds: number
  readonly gold: Decimal
  readonly exp: Decimal
  readonly kills: number
}

export function simulateOfflineProgress(state: GameState, seconds: number): OfflineReward {
  const cappedSeconds = Math.min(Math.max(seconds, 0), BALANCE.offline.capSeconds)
  const effectiveSeconds = Math.floor(cappedSeconds * BALANCE.offline.efficiency)
  let gold = new Decimal(0)
  let exp = new Decimal(0)
  let kills = 0
  for (let index = 0; index < effectiveSeconds; index += 1) {
    const tick = tickCombat(state, 1)
    gold = gold.add(tick.goldGained)
    exp = exp.add(tick.expGained)
    if (tick.killed) {
      kills += 1
    }
  }
  state.elapsedSeconds += effectiveSeconds
  return { simulatedSeconds: effectiveSeconds, gold, exp, kills }
}