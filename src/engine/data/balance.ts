export const BALANCE = {
  player: {
    startingLevel: 1,
    baseDamage: 5,
    damageGrowthPerLevel: 1.08,
    attackIntervalSeconds: 1,
    expCurveBase: 10,
    expCurveGrowth: 1.5,
  },
  enemy: {
    hpGrowthPerKill: 1.15,
    goldGrowthPerKill: 1.12,
    expGrowthPerKill: 1.1,
  },
  offline: {
    efficiency: 0.5,
    capSeconds: 12 * 60 * 60,
  },
  prestige: {
    multiplierPerReset: 0.1,
  },
} as const