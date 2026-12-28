# План: система характеристик (Stats System) + вкладка «Информация о персонаже»

## Контекст и принятые решения

Сейчас бой — непрерывный DPS (`tickCombat` списывает HP врага каждые 100 мс), игрока не атакуют, HP/MP в `GameState` нет, критов нет, оффлайн-симуляция гоняет бой пакетно. ТЗ требует 32 стата в 4 секциях + 4 счётчика статистики.

Согласовано с пользователем:

1. **Полноценный бой.** Атаки обеих сторон дискретные: игрок — раз в `BALANCE.player.attackIntervalSeconds` (1 с) с проверкой крита; враг — раз в `BALANCE.enemy.attackIntervalSeconds` (1.5 с). `critChance`/`critMultiplier`, `evasionPercent`, `defensePercent` становятся реальными механиками.
2. **Смерть.** При HP ≤ 0: сброс прогресса локации (хук `resetLocationProgress` — сейчас это сброс `enemyHp` до максимума), пауза респавна `BALANCE.combat.respawnSeconds` (3 с; во время паузы обе стороны не атакуют и не регенерируют), затем полные HP/MP. Золото/опыт/убийства/статистика не теряются. Локации и их механики — будущая задача.
3. **Оффлайн-бой полностью отключается.** `simulateOfflineProgress` не вызывается; при загрузке сейва герой получает полные HP/MP (HP/MP вообще не сериализуются). `src/engine/core/offline.ts` удаляется, блок `BALANCE.offline` удаляется. Концепция н.п. и стратегий документируется в `docs/ARCHITECTURE.md` как будущая система (см. шаг 9).
4. **UI.** На вкладке «Информация» сверху компактная сводка (Статус · Время · Золото; Уровень уже в шапке панели, Опыт — в `ExperienceBar`, Убийства заменяет секция «Статистика персонажа»), ниже — 4 секции из ТЗ с центрированными заголовками и двумя колонками. Только статические Tailwind-классы (инвариант 8 в `docs/ARCHITECTURE.md`).

Нейминг: `run_speed` нормализуется к `runSpeed` (единый camelCase в кодовой базе).

---

## 1. Контракты данных — `src/engine/systems/stats/types.ts` (новый)

```ts
// Основные атрибуты (6) — источник для производных формул
export type PrimaryStatId =
  | 'strength' | 'intelligence' | 'endurance' | 'dexterity' | 'vitality' | 'recovery'

// Проценты (11) — number
export type PercentStatId =
  | 'critChance' | 'critMultiplier' | 'defensePercent' | 'evasionPercent'
  | 'fireResistance' | 'coldResistance' | 'poisonResistance' | 'bleedResistance'
  | 'undeadResistance' | 'divineResistance' | 'chaosResistance'

// Скорости (3) — number
export type RateStatId = 'runSpeed' | 'hpRegenPerSecond' | 'mpRegenPerSecond'

// Decimal-статы (18): 6 основных + maxHealth, maxMana, totalDamage, physicalAccuracy,
// physicalDamage, fireDamage, coldDamage, poisonDamage, undeadDamage, chaosDamage,
// bleedDamage, divineDamage
export type DecimalStatId = Exclude<StatId, PercentStatId | RateStatId>
export type StatId = PrimaryStatId | PercentStatId | RateStatId |
  'maxHealth' | 'maxMana' | 'totalDamage' | 'physicalAccuracy' |
  'physicalDamage' | 'fireDamage' | 'coldDamage' | 'poisonDamage' |
  'undeadDamage' | 'chaosDamage' | 'bleedDamage' | 'divineDamage'

export type StatModifierKind = 'flat' | 'increasedPercent' | 'more' | 'override'

export interface StatModifier {
  readonly stat: StatId
  readonly kind: StatModifierKind
  readonly value: Decimal
}

export interface CharacterStats {
  readonly decimal: Readonly<Record<DecimalStatId, Decimal>>
  readonly percent: Readonly<Record<PercentStatId, number>>
  readonly rate: Readonly<Record<RateStatId, number>>
}

export interface CharacterStatistics {
  monstersKilled: Decimal        // замещает прежнее kills: number
  highestDamageDealt: Decimal
  highestDamageTaken: Decimal
  locationsCleared: number       // всегда 0 до системы локаций
}

export interface StatComputeInput {
  readonly classId: HeroClassId
  readonly level: number
  readonly modifiers: readonly StatModifier[] // экипировка/пассивки/баффы — пока пусто
}
```

Сериализованный вид для снапшота (в `src/engine/types/snapshot.ts`):

```ts
export interface UiStats {
  decimal: Record<DecimalStatId, string>
  percent: Record<PercentStatId, number>
  rate: Record<RateStatId, number>
}
export interface UiStatistics {
  monstersKilled: string
  highestDamageDealt: string
  highestDamageTaken: string
  locationsCleared: number
}
```

---

## 2. `src/engine/data/balance.ts` — формулы скейлинга

Все коэффициенты только здесь. Предлагаемые значения (стартовые, правятся в балансе):

```ts
player: {
  startingLevel: 1,
  baseDamage: 5,                  // база физического урона (как сейчас)
  damageGrowthPerLevel: 1.08,
  attackIntervalSeconds: 1,
  expCurveBase: 10, expCurveGrowth: 1.5,
  baseHealth: 50, healthGrowthPerLevel: 12,
  baseMana: 40, manaGrowthPerLevel: 8,
},
attributes: {
  growthPerLevel: { strength: 2, intelligence: 2, endurance: 1.5, dexterity: 2, vitality: 2, recovery: 1 },
  vitalityToHealth: 8,            // maxHealth += Живучесть × 8
  intelligenceToMana: 6,          // maxMana += Интеллект × 6
  strengthToPhysicalDamage: 0.5,  // physicalDamage += Сила × 0.5
  strengthToDefensePercent: 0.2,  // defensePercent += Сила × 0.2
  dexterityToAccuracy: 2,         // physicalAccuracy += Ловкость × 2
  dexterityToEvasionPercent: 0.1, // evasionPercent += Ловкость × 0.1
  enduranceToRunSpeed: 0.5,       // runSpeed = runSpeedBase + Выносливость × 0.5
  runSpeedBase: 5,
  recoveryToHpRegenPerSecond: 0.5,
  recoveryToMpRegenPerSecond: 0.3,
},
combat: {
  baseCritMultiplierPercent: 150, // крит = урон × 1.5 (итоговый процент)
  respawnSeconds: 3,
  maxDamageReductionPercent: 75,  // кап защиты %
  maxEvasionChancePercent: 75,    // кап уклонения %
},
enemy: {
  hpGrowthPerKill: 1.15, goldGrowthPerKill: 1.12, expGrowthPerKill: 1.1,
  damageGrowthPerKill: 1.12,
  attackIntervalSeconds: 1.5,
},
```

Блок `offline` удалить (будущая система н.п. заведёт свои коэффициенты).

Формулы производных (база до модификаторов):
- `maxHealth = baseHealth + healthGrowthPerLevel × (level − 1) + vitality × vitalityToHealth`
- `maxMana` — аналогично через `intelligence`
- `physicalDamage = baseDamage × damageGrowthPerLevel^(level − 1) + strength × strengthToPhysicalDamage`
- Остальные 7 типов урона: база 0 (заполнятся экипировкой/умениями/пассивками позже)
- `totalDamage = сумма всех 8 типов урона` (после агрегации модификаторов каждого типа; криты не включаются — они роллятся в бою)
- `critChance` база 0 (+ плоские бонусы классов), `critMultiplier` база `baseCritMultiplierPercent`
- `physicalAccuracy = dexterity × dexterityToAccuracy`; `defensePercent = strength × strengthToDefensePercent`; `evasionPercent = dexterity × dexterityToEvasionPercent`
- `runSpeed = runSpeedBase + endurance × enduranceToRunSpeed`; регенерации — через `recovery`
- Все сопротивления: база 0

---

## 3. StatCalculator — `src/engine/systems/stats/` (новый каталог)

- `aggregation.ts` — перенести `aggregateStats` из старого `stats.ts` без изменений (конвейер `Base → Flat → Increased% → More → Override`, как в AGENTS.md).
- `calculator.ts`:
  - `computeStats(input: StatComputeInput): CharacterStats` — чистая функция:
    1. Разрешить 6 основных атрибутов: `base = class.startingAttributes[stat] + growthPerLevel[stat] × (level − 1)`, прогнать через `aggregateStats` с модификаторами этого стата.
    2. Для каждого производного стата: база по формулам из §2 от разрешённых атрибутов и уровня → `aggregateStats` с его модификаторами.
    3. `totalDamage` — сумма 8 разрешённых типов урона.
    4. Проценты/скорости — числа без округления (округляет UI).
  - `StatCalculator` — кэш + флаг `isDirty`: поля `input`, `cached: CharacterStats | null`, `isDirty`; методы `setInput(input)` / `addModifier(modifier)` / `markDirty()` (ставят `isDirty = true`), `getStats()` (пересчёт только если грязно). Без parameter properties (erasableSyntaxOnly).
- `index.ts` — ре-экспорт публичного API + хелпер `serializeStats(stats: CharacterStats): UiStats`.
- Старый `src/engine/systems/stats.ts` удалить; обновить импорты (`classes.ts`, `combat.ts`).

Владелец калькулятора — `GameEngine`: создаёт при `newGame`/`load`/`reset` с `setInput({ classId, level, modifiers: [] })`, при level-up — `setInput` с новым уровнем (авто-`markDirty`). Тик передаёт в бой снимок `getStats()`.

---

## 4. Бой — переписать `src/engine/systems/combat.ts`

`tickCombat(state: GameState, deltaSeconds: number, stats: CharacterStats): CombatTickResult` (добавляется параметр `stats`; в результате — `killed`, `goldGained`, `expGained`, `levelsGained` как сейчас):

1. Если `respawnSecondsLeft > 0`: уменьшить на `dt`; при достижении 0 → `hp = maxHealth`, `mp = maxMana`, `resetLocationProgress(state)`; выход из тика (бой и регенерация во время паузы не идут).
2. Игрок: `playerAttackProgress += dt`; пока `≥ attackIntervalSeconds` — вычесть интервал, удар:
   - `hit = stats.decimal.totalDamage`; если `Math.random() × 100 < min(critChance, 100)` → `hit ×= critMultiplier / 100`;
   - `enemyHp −= hit`; `highestDamageDealt = max(highestDamageDealt, hit)`;
   - если `enemyHp ≤ 0`: `monstersKilled += 1`, начислить золото/опыт (формулы дропов принимают Decimal-число убийств), цикл leve-up как сейчас, `enemyHp = enemyMaxHp(STARTER_ENEMY, monstersKilled)`.
3. Враг: `enemyAttackProgress += dt`; пока `≥ enemy.attackIntervalSeconds` — вычесть, атака:
   - если `Math.random() × 100 < min(evasionPercent, maxEvasionChancePercent)` — промах;
   - иначе `dmg = enemyDamage(STARTER_ENEMY, monstersKilled) × (1 − min(defensePercent, maxDamageReductionPercent) / 100)`;
   - `hp −= dmg`; `highestDamageTaken = max(highestDamageTaken, dmg)`;
   - если `hp ≤ 0`: `hp = 0`, `respawnSecondsLeft = BALANCE.combat.respawnSeconds`, `resetLocationProgress(state)` (сброс HP врага — «прогресс внутри локации»).
4. Регенерация (только когда не в респавне): `hp = min(maxHealth, hp + hpRegenPerSecond × dt)`, `mp` — аналогично.

`resetLocationProgress(state)` — экспортируемая функция в `combat.ts`: сейчас `enemyHp = enemyMaxHp(STARTER_ENEMY, monstersKilled)`; точка подключения будущей системы локаций.

Формулы (`src/engine/math/formulas.ts`): `enemyMaxHp`/`enemyGoldDrop`/`enemyExpDrop` — параметр `kills: number` → `kills: Decimal` (через `.pow(kills)`); добавить `enemyDamage(template, kills: Decimal) = baseDamage × damageGrowthPerKill^kills`; удалить `playerDamage` (её место занял StatCalculator). В `EnemyTemplate` добавить `baseDamage: number`, у `STARTER_ENEMY` — `baseDamage: 2`.

---

## 5. Состояние и сейвы (saveVersion 2 → 3)

`src/engine/types/game.ts`:
- `PlayerState` += `hp: Decimal`, `mp: Decimal` (рантайм, НЕ сериализуются).
- `GameState`: убрать `kills`; добавить `statistics: CharacterStatistics`; транзитные поля (не сериализуются, при загрузке = 0): `playerAttackProgress: number`, `enemyAttackProgress: number`, `respawnSecondsLeft: number`.

`src/engine/types/save.ts` / `src/engine/core/saveManager.ts`:
- `CURRENT_SAVE_VERSION = 3`.
- `SerializedGameState`: убрать `kills`, добавить `statistics: { monstersKilled: string; highestDamageDealt: string; highestDamageTaken: string; locationsCleared: number }`. `SerializedPlayerState` не меняется (hp/mp не сохраняются — при загрузке всегда полные, как решено).
- Миграция 2→3: `statistics.monstersKilled = new Decimal(old.kills)`, остальные счётчики — 0/0/0; поле `kills` удалить.
- `createInitialState`: `statistics` — нули, `hp/mp = max` из `computeStats(classId, startingLevel)`, таймеры 0.
- `deserializeState`: `statistics` из сейва; `hp/mp = max` через `computeStats(classId, level)` (полное восстановление при загрузке); таймеры 0.
- Удалить `src/engine/core/offline.ts`; в `GameEngine.load` убрать вызов `simulateOfflineProgress` (только `migrateSave` + `deserializeState`).

---

## 6. `src/engine/types/snapshot.ts` и движок

- `PlayerSnapshot` += `hp`, `hpMax`, `mp`, `mpMax` (string).
- `UiSnapshot`: убрать `kills`; добавить `stats: UiStats`, `statistics: UiStatistics`.
- `GameEngine.getSnapshot()`: заполняет `stats` через `serializeStats(calculator.getStats())`, `statistics`, hp/mp из state. Частота снапшотов (150 мс) и протокол команд/событий не меняются. `GameEngine` владеет экземпляром `StatCalculator`; `newGame`/`load`/`reset` — `setInput`; level-up в тике — `setInput` с новым уровнем.

---

## 7. Классы — `src/engine/data/classes.ts`

- `HeroClassDefinition`: `startingStats: Partial<Record<StatKey, number>>` → `startingAttributes: Readonly<Record<PrimaryStatId, number>>` + `startingStatModifiers: readonly StatModifier[]` (плоские бонусы ко вторичным статам). Тип `StatKey` исчезает вместе со старым `stats.ts`.
- Архетипы (стартовые атрибуты; остальные значения — предмет баланса):
  - Воин: strength 15, vitality 14, endurance 12, recovery 8, dexterity 8, intelligence 5; модификаторов нет.
  - Чародейка: intelligence 16, recovery 12, endurance 9, vitality 9, dexterity 8, strength 5; модификаторов нет.
  - Лучник: dexterity 15, endurance 12, recovery 10, vitality 10, strength 8, intelligence 6; `[{ stat: 'critChance', kind: 'flat', value: new Decimal(5) }]` (сохраняет прежний бонус).
- `NewHeroInput`, `SaveSlotMeta`, протокол `newGame` не меняются.

---

## 8. UI — вкладка «Информация»

Новые файлы:
- `src/ui/game/characterStats.ts` — presentation-каталог (как `equipmentSlots.ts`): типы `StatRowDef { key: StatId | 'health' | 'mana'; label: string; format: 'decimal' | 'percent' | 'rate' | 'vital' | 'integer' }`; списки `{ left: StatRowDef[]; right: StatRowDef[] }` для секций «Основные» (6/5), «Атаки» (6/5), «Защита» (5/4); список строк «Статистики» (4). Метки — точно из ТЗ («Здоровье», «Скорость регенерации MP», «Урон (кровотеч.)» и т.д.).
- `src/ui/game/StatRow.tsx` — компактная строка: слева метка (`text-xs uppercase tracking-wide text-zinc-500`), справа значение (`text-xs font-medium text-zinc-200 tabular-nums`); только статические классы.
- `src/ui/game/StatsSection.tsx` — секция с центрированным заголовком (`text-center text-xs font-semibold uppercase tracking-widest text-amber-200/80`) и двумя колонками (`grid grid-cols-2 gap-x-4 gap-y-1`; каждая колонка — `flex flex-col gap-y-1`). Для секции атак над колонками — центрированная крупная строка «Урон (общий)» (value из `stats.decimal.totalDamage`, акцентный цвет). Секция статистики — список в одну колонку.

Изменения:
- `src/ui/format.ts` — добавить `formatPercent(value: number)` (`X,X%`, ru-локаль, ≤1 знак) и `formatRate(value: number)` (`X,X /сек`).
- `src/ui/game/CharacterPanel.tsx` — `CharacterInfo`: сверху сводка `grid grid-cols-3 gap-2` из `StatCard` (Статус · Время · Золото), ниже 4 секции: «Основные характеристики» → «Характеристики атаки» → «Характеристики защиты» → «Статистика персонажа». Строки `health`/`mana` форматируются как `текущее / макс` из `snapshot.player`. Все данные — только из снапшота (атомарный селектор уже есть).
- `src/ui/game/WorldPanel.tsx` — `snapshot.kills` → `snapshot.statistics.monstersKilled` (`formatDecimal`; `enemyMaxHp(STARTER_ENEMY, new Decimal(...))`).
- Стор `gameStore.ts` не меняется (типы протекают автоматически).

---

## 9. `docs/ARCHITECTURE.md`

- Раздел `systems/`: подсистема `stats/` (StatCalculator, конвейер, `isDirty`), обновлённое описание `combat` (дискретные атаки, криты, смерть/респавн, `resetLocationProgress`), удалить упоминание `simulateOfflineProgress`.
- Новая секция «Система характеристик»: группы `StatId`, формулы скейлинга из атрибутов, роль `totalDamage`, где живут константы (`balance.ts`).
- Сейвы: `CURRENT_SAVE_VERSION = 3`, миграция 2→3 (`kills` → `statistics.monstersKilled`), hp/mp не сериализуются и при загрузке восстанавливаются полными.
- `UiSnapshot`: `stats` + `statistics` + hp/mp игрока.
- Раздел оффлайна переписать: **оффлайн-бой отключён**; зафиксировать будущую систему — при закрытии сессии герой возвращается в ближайший населённый пункт (н.п.; не реализовано), в н.п. игрок выбирает стратегию оффлайн-прогресса: `training` (рост основных характеристик), `work` (накопление только золота), `gear_upgrade` (плавный рост характеристик вещей).
- Инварианты: №2 — конвейер агрегации реализован через StatCalculator (кэш по `isDirty`); добавить: hp/mp — рантайм-состояние, не попадают в сейв. Остальные инварианты (включая №8 про статические Tailwind-классы) сохранить.

---

## 10. Чеклист файлов (порядок; после каждого шага — проверка типов)

1. `src/engine/systems/stats/types.ts` — новый
2. `src/engine/systems/stats/aggregation.ts` — новый (перенос `aggregateStats`)
3. `src/engine/systems/stats/calculator.ts` — новый (`computeStats` + `StatCalculator`)
4. `src/engine/systems/stats/index.ts` — новый (ре-экспорт + `serializeStats`)
5. `src/engine/systems/stats.ts` — удалить
6. `src/engine/data/balance.ts` — блоки `attributes`, `combat`, новые поля `player`/`enemy`; удалить `offline`
7. `src/engine/data/enemies.ts` — `baseDamage` в шаблон и `STARTER_ENEMY`
8. `src/engine/data/classes.ts` — `startingAttributes` + `startingStatModifiers`
9. `src/engine/math/formulas.ts` — Decimal-`kills`, `enemyDamage`, удалить `playerDamage`
10. `src/engine/types/game.ts` — `statistics`, hp/mp, транзитные таймеры
11. `src/engine/types/save.ts` — `statistics` в сериализации, убрать `kills`
12. `src/engine/core/saveManager.ts` — версия 3, миграция 2→3, `createInitialState`/`deserializeState` через `computeStats`
13. `src/engine/core/offline.ts` — удалить
14. `src/engine/systems/combat.ts` — переписать (дискретные атаки, криты, атаки врага, смерть/респавн, регенерация, `resetLocationProgress`)
15. `src/engine/types/snapshot.ts` — `UiStats`/`UiStatistics`/hp/mp
16. `src/engine/core/gameEngine.ts` — StatCalculator, `load` без оффлайна, новый снапшот
17. `src/ui/game/characterStats.ts` — новый каталог
18. `src/ui/game/StatRow.tsx` — новый
19. `src/ui/game/StatsSection.tsx` — новый
20. `src/ui/format.ts` — `formatPercent`, `formatRate`
21. `src/ui/game/CharacterPanel.tsx` — сводка + 4 секции
22. `src/ui/game/WorldPanel.tsx` — `statistics.monstersKilled`
23. `docs/ARCHITECTURE.md` — обновления из §9

## 11. Проверка

- `npm run lint` и `npm run build` (tsc strict) — без ошибок.
- Ручной прогон: новая игра (каждый класс) → вкладка «Информация»: сводка + 4 секции с живыми числами (напр., Воин ур.1: Сила 15 → Урон (физ.) 12.5, Защита 3%, Здоровье 162/162); манекен отвечает ударом (HP падает, регенерирует); смерть → пауза 3 с (HP 0) → полное восстановление; счётчики «Убито монстров» и «Самый большой нанесённый урон» растут; «Пройдено локаций» = 0.
- Сохранение/загрузка: существующий сейв v2 мигрирует (монстры сохранены), при загрузке HP/MP полные, оффлайн-начислений нет.
- WorldPanel: полоса HP врага и счётчик убийств работают с Decimal.

## Риски и заметки

- Числа баланса — стартовые предложения; старый DPS воина 7/сек становится ~12.5/удар — темп early game изменится (правится в `balance.ts`).
- Экспоненциальный рост урона врага (`1.12^kills`) рано или поздно обгонит рост игрока → «стена» и циклы смерти на больших счётчиках убийств; это тот же барьер, что и сейчас (рост HP врага), лечится будущими локациями/престижем — вне рамок задачи.
- Броски крита/уклонения — `Math.random()` в воркере; не детерминированы между сессиями (ок: оффлайн отключён, броски не сохраняются).
- `Decimal.pow` с Decimal-показателем для скейла врага — проверить поведение break_eternity на больших значениях при верификации.
- Снапшот вырастет (~40 полей, <1 КБ) — троттлинг 150 мс не менять.
- `physicalAccuracy` и сопротивления пока display-only (нет врагов с уклонением/стихиями); StatCalculator готов к источникам модификаторов (`addModifier`) для будущей экипировки/пассивок.

## Вне рамок

Система локаций и «прогресс внутри локации» глубже сброса HP врага; н.п. и оффлайн-стратегии (только документирование); потребители маны (умения); стихийный урон врагов; точность против уклонения врагов; престиж; экипировка как источник модификаторов.