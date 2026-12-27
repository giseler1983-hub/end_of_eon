export type EngineDomainEvent =
  | { readonly type: 'enemyKilled'; readonly enemyId: string }
  | { readonly type: 'levelUp'; readonly level: number }