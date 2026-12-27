import { BALANCE } from '../data/balance'
import { getHeroClass } from '../data/classes'
import { STARTER_ENEMY } from '../data/enemies'
import { Decimal } from '../math/decimal'
import {
  enemyExpDrop,
  enemyGoldDrop,
  enemyMaxHp,
  expToNextLevel,
  playerDamage,
} from '../math/formulas'
import type { GameState } from '../types/game'

export interface CombatTickResult {
  readonly killed: boolean
  readonly goldGained: Decimal
  readonly expGained: Decimal
  readonly levelsGained: number
}

export function tickCombat(state: GameState, deltaSeconds: number): CombatTickResult {
  let killed = false
  let goldGained = new Decimal(0)
  let expGained = new Decimal(0)
  let levelsGained = 0

  const classFlatDamage = getHeroClass(state.classId).startingStats['damage'] ?? 0
  const damage = playerDamage(state.player.level, new Decimal(classFlatDamage))
    .mul(new Decimal(deltaSeconds))
    .div(BALANCE.player.attackIntervalSeconds)
  state.enemyHp = state.enemyHp.sub(damage)

  if (state.enemyHp.gt(0)) {
    return { killed, goldGained, expGained, levelsGained }
  }

  const gold = enemyGoldDrop(STARTER_ENEMY, state.kills)
  const exp = enemyExpDrop(STARTER_ENEMY, state.kills)
  state.player.gold = state.player.gold.add(gold)
  state.player.exp = state.player.exp.add(exp)
  state.kills += 1
  state.enemyHp = enemyMaxHp(STARTER_ENEMY, state.kills)
  killed = true
  goldGained = gold
  expGained = exp

  let threshold = expToNextLevel(state.player.level)
  while (state.player.exp.gte(threshold)) {
    state.player.exp = state.player.exp.sub(threshold)
    state.player.level += 1
    levelsGained += 1
    threshold = expToNextLevel(state.player.level)
  }

  return { killed, goldGained, expGained, levelsGained }
}