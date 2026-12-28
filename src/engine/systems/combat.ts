import { BALANCE } from '../data/balance'
import { STARTER_ENEMY } from '../data/enemies'
import { Decimal } from '../math/decimal'
import {
  enemyDamage,
  enemyExpDrop,
  enemyGoldDrop,
  enemyMaxHp,
  expToNextLevel,
} from '../math/formulas'
import type { CharacterStats } from './stats/types'
import type { GameState } from '../types/game'

export interface CombatTickResult {
  readonly killed: boolean
  readonly goldGained: Decimal
  readonly expGained: Decimal
  readonly levelsGained: number
}

export function resetLocationProgress(state: GameState): void {
  state.enemyHp = enemyMaxHp(STARTER_ENEMY, state.statistics.monstersKilled)
}

export function tickCombat(
  state: GameState,
  deltaSeconds: number,
  stats: CharacterStats,
): CombatTickResult {
  let killed = false
  let goldGained = new Decimal(0)
  let expGained = new Decimal(0)
  let levelsGained = 0

  if (state.respawnSecondsLeft > 0) {
    state.respawnSecondsLeft = Math.max(0, state.respawnSecondsLeft - deltaSeconds)
    if (state.respawnSecondsLeft > 0) {
      return { killed, goldGained, expGained, levelsGained }
    }
    state.player.hp = stats.decimal.maxHealth
    state.player.mp = stats.decimal.maxMana
    resetLocationProgress(state)
    return { killed, goldGained, expGained, levelsGained }
  }

  state.playerAttackProgress += deltaSeconds
  while (state.playerAttackProgress >= BALANCE.player.attackIntervalSeconds) {
    state.playerAttackProgress -= BALANCE.player.attackIntervalSeconds

    let hit = stats.decimal.totalDamage
    const critChance = Math.min(stats.percent.critChance, 100)
    if (Math.random() * 100 < critChance) {
      hit = hit.mul(new Decimal(stats.percent.critMultiplier).div(100))
    }
    if (hit.gt(state.statistics.highestDamageDealt)) {
      state.statistics.highestDamageDealt = hit
    }
    state.enemyHp = state.enemyHp.sub(hit)

    if (state.enemyHp.lte(0)) {
      const killsBefore = state.statistics.monstersKilled
      const gold = enemyGoldDrop(STARTER_ENEMY, killsBefore)
      const exp = enemyExpDrop(STARTER_ENEMY, killsBefore)
      state.player.gold = state.player.gold.add(gold)
      state.player.exp = state.player.exp.add(exp)
      state.statistics.monstersKilled = killsBefore.add(1)
      killed = true
      goldGained = gold
      expGained = exp
      resetLocationProgress(state)

      let threshold = expToNextLevel(state.player.level)
      while (state.player.exp.gte(threshold)) {
        state.player.exp = state.player.exp.sub(threshold)
        state.player.level += 1
        levelsGained += 1
        threshold = expToNextLevel(state.player.level)
      }
    }
  }

  state.enemyAttackProgress += deltaSeconds
  while (state.enemyAttackProgress >= BALANCE.enemy.attackIntervalSeconds) {
    state.enemyAttackProgress -= BALANCE.enemy.attackIntervalSeconds

    const evasionChance = Math.min(
      stats.percent.evasionPercent,
      BALANCE.combat.maxEvasionChancePercent,
    )
    if (Math.random() * 100 < evasionChance) {
      continue
    }

    const damageReduction = Math.min(
      stats.percent.defensePercent,
      BALANCE.combat.maxDamageReductionPercent,
    )
    const damage = enemyDamage(STARTER_ENEMY, state.statistics.monstersKilled).mul(
      new Decimal(100 - damageReduction).div(100),
    )
    if (damage.gt(state.statistics.highestDamageTaken)) {
      state.statistics.highestDamageTaken = damage
    }
    state.player.hp = state.player.hp.sub(damage)

    if (state.player.hp.lte(0)) {
      state.player.hp = new Decimal(0)
      state.respawnSecondsLeft = BALANCE.combat.respawnSeconds
      resetLocationProgress(state)
      break
    }
  }

  if (state.respawnSecondsLeft <= 0) {
    const maxHealth = stats.decimal.maxHealth
    if (state.player.hp.lt(maxHealth)) {
      const regenerated = state.player.hp.add(
        new Decimal(stats.rate.hpRegenPerSecond).mul(deltaSeconds),
      )
      state.player.hp = regenerated.gt(maxHealth) ? maxHealth : regenerated
    }
    const maxMana = stats.decimal.maxMana
    if (state.player.mp.lt(maxMana)) {
      const regenerated = state.player.mp.add(
        new Decimal(stats.rate.mpRegenPerSecond).mul(deltaSeconds),
      )
      state.player.mp = regenerated.gt(maxMana) ? maxMana : regenerated
    }
  }

  return { killed, goldGained, expGained, levelsGained }
}