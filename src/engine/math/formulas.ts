import { BALANCE } from '../data/balance'
import type { EnemyTemplate } from '../data/enemies'
import { Decimal } from './decimal'

export function expToNextLevel(level: number): Decimal {
  return new Decimal(BALANCE.player.expCurveBase)
    .mul(new Decimal(BALANCE.player.expCurveGrowth).pow(level - 1))
}

export function enemyMaxHp(template: EnemyTemplate, kills: Decimal): Decimal {
  return new Decimal(template.baseHp)
    .mul(new Decimal(BALANCE.enemy.hpGrowthPerKill).pow(kills))
}

export function enemyDamage(template: EnemyTemplate, kills: Decimal): Decimal {
  return new Decimal(template.baseDamage)
    .mul(new Decimal(BALANCE.enemy.damageGrowthPerKill).pow(kills))
}

export function enemyGoldDrop(template: EnemyTemplate, kills: Decimal): Decimal {
  return new Decimal(template.baseGoldDrop)
    .mul(new Decimal(BALANCE.enemy.goldGrowthPerKill).pow(kills))
}

export function enemyExpDrop(template: EnemyTemplate, kills: Decimal): Decimal {
  return new Decimal(template.baseExpDrop)
    .mul(new Decimal(BALANCE.enemy.expGrowthPerKill).pow(kills))
}