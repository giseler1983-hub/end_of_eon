import { BALANCE } from '../data/balance'
import type { EnemyTemplate } from '../data/enemies'
import { Decimal } from './decimal'

export function playerDamage(level: number, flatDamageBonus: Decimal = new Decimal(0)): Decimal {
  return new Decimal(BALANCE.player.baseDamage)
    .mul(new Decimal(BALANCE.player.damageGrowthPerLevel).pow(level - 1))
    .add(flatDamageBonus)
}

export function expToNextLevel(level: number): Decimal {
  return new Decimal(BALANCE.player.expCurveBase)
    .mul(new Decimal(BALANCE.player.expCurveGrowth).pow(level - 1))
}

export function enemyMaxHp(template: EnemyTemplate, kills: number): Decimal {
  return new Decimal(template.baseHp)
    .mul(new Decimal(BALANCE.enemy.hpGrowthPerKill).pow(kills))
}

export function enemyGoldDrop(template: EnemyTemplate, kills: number): Decimal {
  return new Decimal(template.baseGoldDrop)
    .mul(new Decimal(BALANCE.enemy.goldGrowthPerKill).pow(kills))
}

export function enemyExpDrop(template: EnemyTemplate, kills: number): Decimal {
  return new Decimal(template.baseExpDrop)
    .mul(new Decimal(BALANCE.enemy.expGrowthPerKill).pow(kills))
}