# ARCHITECTURE.md — EndofEon

Краткое резюме текущей архитектуры. Обновлять после утверждения каждой крупной новой системы.

## Слои

- `src/engine/` — headless-ядро. Запрещены импорты `react` / `zustand` / `lucide-react` и доступ к `window` / `document`.
  - `core/` — `GameLoop` (фиксированный шаг, по умолчанию 100 мс), `EventBus` (доменные события), `SaveManager` (`saveVersion` + миграции, `Decimal` ↔ строка, валидация `isSaveFile`, чистый API слотов: ключи хранилища, `createSlotIndex` / `createSlotMeta` / `parseSlotIndex` / `upsertSlotMeta` / `removeSlotFromIndex` / `findLastActiveSlot` / `sortSlotsByLastPlayed`), `simulateOfflineProgress` (пакетная симуляция с эффективностью и капом из баланса), `GameEngine` (композиция состояния, цикла, сейвов; `newGame(hero)` создаёт состояние с классом и стартует цикл).
  - `math/` — обёртки над `break_eternity.js` (`Decimal`), формулы урона игрока (`playerDamage(level, flatDamageBonus)`), кривой опыта, HP/дропов врагов.
  - `systems/` — `combat` (тик-бой: урон с учётом flat-бонуса урона класса, смерть врага, дропы, левелапы), `stats` (конвейер `Base → Flat → Increased% → More → Overrides`), `items` (`ItemTemplate.slot: EquipmentSlotId`) / `passives` / `crafting` / `prestige` (типизированные контракты и пустые базы данных).
  - `data/` — `balance.ts` (все коэффициенты баланса), `enemies.ts` (шаблоны врагов), `classes.ts` (реестр `HeroClassDefinition`: `HeroClassId = string` без union, стартовые статы, акцентный цвет hex, имя иконки; `getHeroClass` с fallback на дефолтный класс).
  - `types/` — `GameState` (включая `heroName` / `classId`), `UiSnapshot` (включая `heroName` / `classId`), `equipment.ts` (`EquipmentSlotId` — канонический список из 11 слотов экипировки), `SaveFile`, `SaveSlotMeta` / `SaveSlotIndex`, протокол `WorkerCommand`/`WorkerEvent` (команда `newGame`), доменные события движка.
- `src/worker/game.worker.ts` — точка входа Web Worker: создаёт `GameEngine`, обрабатывает команды из стора, отправляет `UiSnapshot` не чаще ~6 раз в секунду (интервал 150 мс). После `newGame` сразу шлёт событие `saved`, чтобы стор персистил новый слот.
- `src/store/gameStore.ts` — Zustand-стор: хранит `UiSnapshot`, `status`, `screen: 'title' | 'heroSelect' | 'game'`, список слотов `SaveSlotMeta[]` и `activeSlotId`; отправляет команды в воркер; выполняет весь I/O с `localStorage` (индекс слотов, блобы сейвов, миграция legacy-сейва, автосейв). Здесь же объявлены чистые типы вкладок UI: `CharacterPanelTab`, `WorldPanelTab`, `InventoryCategory`.
- `src/ui/` — React-компоненты (`App`, `TitleScreen`, `NewHeroModal`, `HeroSelectModal`, `HeroSelectScreen`, `HeroSlotList`, `ControlBar`, `heroIcons`, `format`): только визуализация и вызов экшенов стора через атомарные селекторы. UI не знает ключей хранилища и структуры индекса.
  - `src/ui/game/` — модульный игровой экран: `GameScreen` (оболочка), `CharacterPanel`, `WorldPanel`, `EquipmentDoll` + `equipmentSlots` / `slotIcons` (таблица и раскладка слотов), `InventoryPanel`, `ExperienceBar`, `TabBar` (generic-переключатель вкладок), `PanelPlaceholder`, `StatCard`.

## Экраны и герои

- `App` рендерит `TitleScreen` при `'title'`, `HeroSelectScreen` при `'heroSelect'` и `GameScreen` при `'game'`.
- Заставка: название END OF EON + три кнопки — «Новая игра» (модалка создания героя: имя + сетка карточек классов из реестра `classes.ts`), «Продолжить» (активна при наличии слотов, грузит последнего активного), «Выбрать героя» (модалка со списком слотов через общий `HeroSlotList`).
- `HeroSelectScreen` — полноэкранный список героев (тот же `HeroSlotList`: «Играть» / «Удалить» с двухшаговым подтверждением) + «Главное меню» (`returnToTitle()`); открывается с игрового экрана кнопкой «К выбору героя» (`exitToHeroSelect()`: команды `save` + `pause` воркеру, затем `screen: 'heroSelect'`).
- Движок стартует только через `newGame` или загрузку слота (`load` + `start`); `init()` стора лишь читает индекс слотов и ставит title-экран.
- Иконки классов резолвит UI (`heroIcons.ts`) по строковому имени с fallback; акцентный цвет применяется inline-стилем (динамические tailwind-классы небезопасны).

## Игровой экран (`GameScreen`)

- Оболочка `100vh` без прокрутки страницы: три колонки (левая `w-[24%]` — персонаж, центральная `flex-1` — мир + Paper Doll `w-72 xl:w-80`, правая `w-[24%]` — инвентарь) и нижняя полоса `ExperienceBar`.
- `CharacterPanel`: имя героя + кнопка возврата к выбору героя; блок класса (иконка и акцентный цвет из реестра `classes.ts`, уровень из снапшота); три вкладки (`CharacterPanelTab`): «Информация» (карточки статов из снапшота), «Активные умения» и «Пассивные умения» (заглушки `PanelPlaceholder`); контент с внутренней прокруткой.
- `WorldPanel`: три вкладки (`WorldPanelTab`) — «Текущая локация» (тренировочный манекен: HP врага через `enemyMaxHp(STARTER_ENEMY, kills)`, счётчик убийств, `ControlBar`), «Карта акта» и «Список актов» (заглушки).
- `EquipmentDoll`: 11 пустых слотов из `EquipmentSlotId`; таблица слотов и CSS-grid-раскладка — в `equipmentSlots.ts`: 4 ряда × 3 колонки через `gridTemplateAreas`, где каждый ряд — CSS-строка в кавычках (ряд 1: `. helm amulet`; высокий ряд 2: `weapon chest offhand`; ряд 3: `ringLeft belt ringRight`; ряд 4: `gloves legs boots`), высоты рядов — в `gridTemplateRows` (обычные 64px, высокий 140px). Иконки резолвит `slotIcons.ts` с fallback.
- `InventoryPanel`: четыре категории (`InventoryCategory`) в один ряд (`flex-nowrap`, компактный шрифт) и пустая сетка 6×10 ячеек с прокруткой — задел под будущее наполнение.
- `ExperienceBar`: полоса прогресса до следующего уровня (`expToNextLevel(level)` из `engine/math/formulas`), текст «текущий / необходимый XP · проценты».
- Типы вкладок объявлены в `gameStore.ts`; состояние активной вкладки — локальный `useState` в каждой панели (UI-состояние не персистится).

## Поток данных

```
UI (actions) → Zustand → postMessage(EngineCommand) → Worker/GameEngine
→ tick(dt) → UiSnapshot (throttle 150 мс) → postMessage(EngineEvent)
→ Zustand.setState → рендер через селекторы
```

Ветка создания героя: `NewHeroModal → startNewGame → postMessage(newGame) → engine.newGame → saved → store персистит блоб + мету слота`.

## Сейвы, слоты и оффлайн-прогресс

- Хранилище (`localStorage`): `endofeon:slots` — индекс `SaveSlotIndex { saveVersion, activeSlotId, slots: SaveSlotMeta[] }`; `endofeon:slot:<slotId>` — `SaveFile` каждого героя.
- `SaveSlotMeta` содержит `slotId`, `heroName`, `classId`, `level`, `createdAtEpochMs`, `lastPlayedEpochMs`, `playtimeSeconds`; обновляется при каждом `saved` (уровень/время берутся из сериализованного сейва).
- `SaveFile { saveVersion, savedAtEpochMs, state }`; все `Decimal` сериализуются в строки.
- `migrateSave` прогоняет сейв по цепочке миграций до текущей версии (`CURRENT_SAVE_VERSION = 2`; миграция 1→2 добавляет `heroName`/`classId` дефолтного героя).
- Legacy-сейв `endofeon:save` мигрируется в слот при первом `init()` стора, старый ключ удаляется.
- Битый/отсутствующий блоб слота вычищается из индекса при попытке загрузки.
- Автосейв: при `visibilitychange → hidden` и раз в 30 секунд при `status === 'running'`.
- При загрузке сейва считается дельта времени с `savedAtEpochMs` и прогоняется через `simulateOfflineProgress`.

## Ключевые инварианты

1. Игровая логика работает только через `deltaSeconds`; UI не участвует в тиках.
2. Финальные статы не меняются напрямую — только конвейером агрегации из `systems/stats.ts` (кэш по `isDirty` добавляется при подключении реальных источников модификаторов). Стартовые бонусы классов пока применяются в бою как flat-бонус урона из реестра.
3. Все константы баланса — в `src/engine/data/balance.ts`; базовые значения шаблонов (враги, классы) — в соответствующих файлах `src/engine/data/`.
4. Каждый файл компилируется в строгом режиме TypeScript без `any` и `as unknown as`.
5. Список героев и метаданные слотов управляются только на уровне `saveManager` / `gameStore`; UI не знает ключей хранилища и не хардкодит списки персонажей.
6. `EquipmentSlotId` (`engine/types/equipment.ts`) — единственный источник истины о слотах экипировки (используется и `ItemTemplate.slot`, и Paper Doll); таблица слотов с подписями/иконками — presentation-данные UI (`ui/game/equipmentSlots.ts`), типизированная как `Record<EquipmentSlotId, …>`.
7. Paper Doll и инвентарь — пустые каркасные сетки: состояние экипировки и инвентаря в стор ещё не введены.
8. Динамическая конкатенация Tailwind-классов запрещена (`col-start-${n}`, `${prefix}-${value}`): сканер Tailwind не видит классы, собранные в рантайме. Разрешены только полные статические строки — литералы в `className`, условный выбор между полными строками, карты `Record<Id, string>` с литералами; динамические размеры/позиции передавать inline-стилями (`style={{ … }}`).