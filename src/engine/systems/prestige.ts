import { BALANCE } from '../data/balance'
import { Decimal } from '../math/decimal'

export interface PrestigeState {
  readonly resets: number
  readonly permanentMultiplier: Decimal
}

export function computePrestigeMultiplier(resets: number): Decimal {
  return new Decimal(1).add(
    new Decimal(BALANCE.prestige.multiplierPerReset).mul(resets),
  )
}

export function createPrestigeState(resets: number): PrestigeState {
  return {
    resets,
    permanentMultiplier: computePrestigeMultiplier(resets),
  }
}