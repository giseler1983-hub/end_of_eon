# ARCHITECTURE.md — EndofEon

Краткое резюме текущей архитектуры. Обновлять после утверждения каждой крупной новой системы.

## Слои

- `src/engine/` — headless-ядро. Запрещены импорты `react` / `zustand` / `lucide-react` и доступ к `window` / `document`.
  - `core/` — `GameLoop` (фиксированный шаг, по умолчанию 100 мс), `EventBus` (доменные события), `SaveManager` (`saveVersion` + миграции, `Decimal` ↔ строка, валидация `isSaveFile`, чистый API слотов: ключи хранилища, `createSlotIndex` / `createSlotMeta` / `parseSlotIndex` / `upsertSlotMeta` / `removeSlotFromIndex` / `findLastActiveSlot` / `sortSlotsByLastPlayed`), `GameEngine` (композиция состояния, цикла, сейвов и экземпляра `StatCalculator`; `newGame(hero)` создаёт состояние с классом и стартует цикл; при level-up калькулятор получает новый уровень через `setInput`).
  - `math/` — обёртки над `break_eternity.js` (`Decimal`), формулы урона/HP/дропов врагов (`enemyMaxHp`, `enemyDamage`, `enemyGoldDrop`, `enemyExpDrop` — все принимают `kills: Decimal`), кривая опыта. Урона игрока здесь больше нет — его считает `StatCalculator`.
  - `systems/` — `combat` (дискретный бой: атаки игрока и врага с интервалами из баланса, криты, уклонение, защита, смерть с паузой респавна, регенерация HP/MP, дропы, левелапы, `resetLocationProgress` — точка подключения будущей системы локаций), `stats/` (подсистема характеристик: типы, конвейер агрегации `Base → Flat → Increased% → More → Override`, `StatCalculator` с кэшем по `isDirty`), `items` (`ItemTemplate.slot: EquipmentSlotId`) / `passives` / `crafting` / `prestige` (типизированные контракты и пустые базы данных).
  - `data/` — `balance.ts` (все коэффициенты баланса: рост атрибутов и производные формулы, капы боя, рост врагов), `enemies.ts` (шаблоны врагов с `baseDamage`), `classes.ts` (реестр `HeroClassDefinition`: `HeroClassId = string` без union, `startingAttributes` — 6 основных атрибутов, `startingStatModifiers` — плоские бонусы ко вторичным статам, акцентный цвет hex, имя иконки; `getHeroClass` с fallback на дефолтный класс).
  - `types/` — `GameState` (включая `heroName` / `classId`, `statistics: CharacterStatistics`, рантайм-`hp`/`mp` игрока и транзитные таймеры атак/респавна), `UiSnapshot` (включая `stats: UiStats`, `statistics: UiStatistics`, hp/mp игрока), `equipment.ts` (`EquipmentSlotId` — канонический список из 11 слотов экипировки), `SaveFile`, `SaveSlotMeta` / `SaveSlotIndex`, протокол `WorkerCommand`/`WorkerEvent` (команда `newGame`), доменные события движка.
- `src/worker/game.worker.ts` — точка входа Web Worker: создаёт `GameEngine`, обрабатывает команды из стора, отправляет `UiSnapshot` не чаще ~6 раз в секунду (интервал 150 мс). После `newGame` сразу шлёт событие `saved`, чтобы стор персистил новый слот.
- `src/store/gameStore.ts` — Zustand-стор: хранит `UiSnapshot`, `status`, `screen: 'title' | 'heroSelect' | 'game'`, список слотов `SaveSlotMeta[]` и `activeSlotId`; отправляет команды в воркер; выполняет весь I/O с `localStorage` (индекс слотов, блобы сейвов, миграция legacy-сейва, автосейв). Здесь же объявлены чистые типы вкладок UI: `CharacterPanelTab`, `WorldPanelTab`, `InventoryCategory`.
- `src/ui/` — React-компоненты (`App`, `TitleScreen`, `NewHeroModal`, `HeroSelectModal`, `HeroSelectScreen`, `HeroSlotList`, `ControlBar`, `heroIcons`, `format`): только визуализация и вызов экшенов стора через атомарные селекторы. UI не знает ключей хранилища и структуры индекса.
  - `src/ui/game/` — модульный игровой экран: `GameScreen` (оболочка), `CharacterPanel`, `WorldPanel`, `EquipmentDoll` + `equipmentSlots` / `slotIcons` (таблица и раскладка слотов), `InventoryPanel`, `ExperienceBar`, `TabBar` (generic-переключатель вкладок), `PanelPlaceholder`, `StatCard`, `StatsSection` + `StatRow` + `characterStats` (presentation-каталог строк характеристик: секции «Основные» / «Атаки» / «Защита» и список статистики).

## Экраны и герои

- `App` рендерит `TitleScreen` при `'title'`, `HeroSelectScreen` при `'heroSelect'` и `GameScreen` при `'game'`.
- Заставка: название END OF EON + три кнопки — «Новая игра» (модалка создания героя: имя + сетка карточек классов из реестра `classes.ts` с чипами стартовых атрибутов и бонусов), «Продолжить» (активна при наличии слотов, грузит последнего активного), «Выбрать героя» (модалка со списком слотов через общий `HeroSlotList`).
- `HeroSelectScreen` — полноэкранный список героев (тот же `HeroSlotList`: «Играть» / «Удалить» с двухшаговым подтверждением) + «Главное меню» (`returnToTitle()`); открывается с игрового экрана кнопкой «К выбору героя» (`exitToHeroSelect()`: команды `save` + `pause` воркеру, затем `screen: 'heroSelect'`).
- Движок стартует только через `newGame` или загрузку слота (`load` + `start`); `init()` стора лишь читает индекс слотов и ставит title-экран.
- Иконки классов резолвит UI (`heroIcons.ts`) по строковому имени с fallback; акцентный цвет применяется inline-стилем (динамические tailwind-классы небезопасны).

## Игровой экран (`GameScreen`)

- Оболочка `100vh` без прокрутки страницы: три колонки (левая `w-[24%]` — персонаж, центральная `flex-1` — мир + Paper Doll `w-72 xl:w-80`, правая `w-[24%]` — инвентарь) и нижняя полоса `ExperienceBar`.
- `CharacterPanel`: имя героя + кнопка возврата к выбору героя; блок класса (иконка и акцентный цвет из реестра `classes.ts`, уровень из снапшота); три вкладки (`CharacterPanelTab`): «Информация» — сводка из трёх `StatCard` (Статус · Время · Золото; уровень — в шапке панели, опыт — в `ExperienceBar`) и четыре секции из снапшота: «Основные характеристики», «Характеристики атаки» (с акцентной строкой «Урон (общий)»), «Характеристики защиты», «Статистика персонажа» — каталог строк в `characterStats.ts`, рендер через `StatsSection` / `StatRow`; «Активные умения» и «Пассивные умения» (заглушки `PanelPlaceholder`); контент с внутренней прокруткой.
- `WorldPanel`: три вкладки (`WorldPanelTab`) — «Текущая локация» (тренировочный манекен: HP врага через `enemyMaxHp(STARTER_ENEMY, statistics.monstersKilled)`, счётчик убийств из `statistics.monstersKilled`, `ControlBar`), «Карта акта» и «Список актов» (заглушки).
- `EquipmentDoll`: 11 пустых слотов из `EquipmentSlotId`; таблица слотов и CSS-grid-раскладка — в `equipmentSlots.ts`: 4 ряда × 3 колонки через `gridTemplateAreas`, где каждый ряд — CSS-строка в кавычках (ряд 1: `. helm amulet`; высокий ряд 2: `weapon chest offhand`; ряд 3: `ringLeft belt ringRight`; ряд 4: `gloves legs boots`), высоты рядов — в `gridTemplateRows` (обычные 64px, высокий 140px). Иконки резолвит `slotIcons.ts` с fallback.
- `InventoryPanel`: четыре категории (`InventoryCategory`) в один ряд (`flex-nowrap`, компактный шрифт) и пустая сетка 6×10 ячеек с прокруткой — задел под будущее наполнение.
- `ExperienceBar`: полоса прогресса до следующего уровня (`expToNextLevel(level)` из `engine/math/formulas`), текст «текущий / необходимый XP · проценты».
- Типы вкладок объявлены в `gameStore.ts`; состояние активной вкладки — локальный `useState` в каждой панели (UI-состояние не персистится).

## Система характеристик (`systems/stats/`)

- `types.ts` — группы `StatId`: 6 основных атрибутов (`PrimaryStatId`: сила, интеллект, выносливость, ловкость, живучесть, восстановление), 11 процентов (`PercentStatId`: шанс/множитель крита, защита, уклонение, 7 сопротивлений), 3 скорости (`RateStatId`: скорость бега, регенерация HP/MP), Decimal-статы (основные + `maxHealth`, `maxMana`, `totalDamage`, `physicalAccuracy` и 8 типов урона). `DecimalStatId = Exclude<StatId, PercentStatId | RateStatId>`.
- `aggregation.ts` — конвейер `aggregateStats`: `Base → Flat → Increased% → More → Override` (последний перекрывает всё).
- `calculator.ts` — `computeStats(input)`: базовые атрибуты = старт класса + рост за уровень, производные по формулам из `balance.ts` (HP/мана через живучесть/интеллект, физический урон через силу, точность/уклонение через ловкость, скорость бега и регенерации через выносливость/восстановление); `totalDamage` — сумма 8 типов урона после агрегации. `StatCalculator` — кэш с флагом `isDirty` (`setInput` / `addModifier` / `markDirty` / `getStats`); владелец — `GameEngine`. Экипировка и пассивки станут источниками модификаторов через `addModifier`.
- `index.ts` — публичный API подсистемы + `serializeStats(stats): UiStats` (Decimal-статы → строки для снапшота).
- Все коэффициенты скейлинга — в `balance.ts` (`attributes`, `combat`, `player`, `enemy`); «магических чисел» в логике нет.
- Снапшот: `UiSnapshot.stats: UiStats` и `UiSnapshot.statistics: UiStatistics` (убийства, максимальный нанесённый/полученный урон, пройденные локации — всегда 0 до системы локаций).

## Поток данных

```
UI (actions) → Zustand → postMessage(EngineCommand) → Worker/GameEngine
→ tick(dt) → UiSnapshot (throttle 150 мс) → postMessage(EngineEvent)
→ Zustand.setState → рендер через селекторы
```

Ветка создания героя: `NewHeroModal → startNewGame → postMessage(newGame) → engine.newGame → saved → store персистит блоб + мету слота`.

## Бой (`systems/combat.ts`)

- Дискретные атаки: игрок раз в `BALANCE.player.attackIntervalSeconds` (1 с), враг раз в `BALANCE.enemy.attackIntervalSeconds` (1.5 с); прогресс атак — транзитные поля `GameState` (не сериализуются).
- Урон игрока = `totalDamage` из снапшота статов; крит — бросок `Math.random()` против `critChance` (кап 100%), множитель `critMultiplier / 100`.
- Атака врага: уклонение — бросок против `evasionPercent` (кап `maxEvasionChancePercent`); иначе урон `enemyDamage(template, kills) × (1 − min(defensePercent, maxDamageReductionPercent) / 100)`.
- Смерть игрока: `hp = 0`, пауза респавна `BALANCE.combat.respawnSeconds` (во время паузы обе стороны не атакуют и не регенерируют), затем полные HP/MP и сброс прогресса локации. Золото/опыт/убийства/статистика не теряются.
- Регенерация HP/MP — только вне паузы респавна, по `hpRegenPerSecond` / `mpRegenPerSecond` из статов.
- `resetLocationProgress(state)` — сбрасывает HP врага до максимума текущей локации; сейчас это `enemyMaxHp(STARTER_ENEMY, monstersKilled)`; точка подключения будущей системы локаций.
- Броски крита/уклонения — `Math.random()` в воркере, не детерминированы между сессиями (офлайн отключён, броски не сохраняются — ок).

## Сейвы, слоты и оффлайн-прогресс

- Хранилище (`localStorage`): `endofeon:slots` — индекс `SaveSlotIndex { saveVersion, activeSlotId, slots: SaveSlotMeta[] }`; `endofeon:slot:<slotId>` — `SaveFile` каждого героя.
- `SaveSlotMeta` содержит `slotId`, `heroName`, `classId`, `level`, `createdAtEpochMs`, `lastPlayedEpochMs`, `playtimeSeconds`; обновляется при каждом `saved` (уровень/время берутся из сериализованного сейва).
- `SaveFile { saveVersion, savedAtEpochMs, state }`; все `Decimal` сериализуются в строки. `CURRENT_SAVE_VERSION = 3`.
- `migrateSave` прогоняет сейв по цепочке миграций: 1→2 добавляет `heroName`/`classId` дефолтного героя; 2→3 заменяет поле `kills` на `statistics` (`monstersKilled` из старого `kills`, остальные счётчики — нули).
- Legacy-сейв `endofeon:save` мигрируется в слот при первом `init()` стора, старый ключ удаляется.
- Битый/отсутствующий блоб слота вычищается из индекса при попытке загрузки.
- Автосейв: при `visibilitychange → hidden` и раз в 30 секунд при `status === 'running'`.
- HP/MP игрока — рантайм-состояние и в сейв не попадают: при создании и загрузке восстанавливаются полностью через `computeStats(classId, level)`.
- Оффлайн-бой отключён: `simulateOfflineProgress` удалён, при загрузке время отсутствия не начисляется. Будущая система (не реализовано): при закрытии сессии герой возвращается в ближайший населённый пункт (н.п.), где игрок выбирает стратегию оффлайн-прогресса — `training` (рост основных характеристик), `work` (накопление только золота), `gear_upgrade` (плавный рост характеристик вещей). Коэффициенты стратегий будущая система заведёт в `balance.ts` сама.

## Ключевые инварианты

1. Игровая логика работает только через `deltaSeconds`; UI не участвует в тиках.
2. Финальные статы не меняются напрямую — только конвейером агрегации `StatCalculator` (`systems/stats/`), кэш по `isDirty`. Источники модификаторов (экипировка, пассивки, баффы) подключаются через `addModifier`; стартовые атрибуты классов — база расчёта, `startingStatModifiers` — плоские модификаторы.
3. Все константы баланса — в `src/engine/data/balance.ts`; базовые значения шаблонов (враги, классы) — в соответствующих файлах `src/engine/data/`.
4. Каждый файл компилируется в строгом режиме TypeScript без `any` и `as unknown as`.
5. Список героев и метаданные слотов управляются только на уровне `saveManager` / `gameStore`; UI не знает ключей хранилища и не хардкодит списки персонажей.
6. `EquipmentSlotId` (`engine/types/equipment.ts`) — единственный источник истины о слотах экипировки (используется и `ItemTemplate.slot`, и Paper Doll); таблица слотов с подписями/иконками — presentation-данные UI (`ui/game/equipmentSlots.ts`), типизированная как `Record<EquipmentSlotId, …>`.
7. Paper Doll и инвентарь — пустые каркасные сетки: состояние экипировки и инвентаря в стор ещё не введены.
8. Динамическая конкатенация Tailwind-классов запрещена (`col-start-${n}`, `${prefix}-${value}`): сканер Tailwind не видит классы, собранные в рантайме. Разрешены только полные статические строки — литералы в `className`, условный выбор между полными строками, карты `Record<Id, string>` с литералами; динамические размеры/позиции передавать inline-стилями (`style={{ … }}`).
9. HP/MP игрока — рантайм-состояние движка, не сериализуются и не восстанавливаются из сейва; при загрузке всегда полные (через `computeStats`).