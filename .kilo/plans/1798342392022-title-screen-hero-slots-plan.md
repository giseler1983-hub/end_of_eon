# План: Title Screen + система слотов сохранений / героев

## Контекст (текущее состояние)

- Один сейв: `localStorage['endofeon:save']` → `SaveFile { saveVersion: 1, savedAtEpochMs, state }`.
- `gameStore.init()` сразу грузит сейв и стартует движок; экранов нет.
- `GameState` не содержит имени/класса героя; урон — `playerDamage(level)` из `BALANCE` (stats-конвейер в бой ещё не подключён).
- `SaveManager` (`src/engine/core/saveManager.ts`) — чистые функции serialize/migrate, без I/O. I/O делает стор (`localStorage`) — это сохраняем.
- Прецедент: шаблоны врагов хранят базовые значения в `src/engine/data/enemies.ts` вне `balance.ts` — стартовые бонусы классов размещаем аналогично в `classes.ts` (данные шаблона, а не «магические числа» в логике).

## Ключевые решения

1. **Хранилище**: остаётся `localStorage` (движок headless, IndexedDB не вводим). Схема:
   - `endofeon:slots` — индекс `SaveSlotIndex { saveVersion, activeSlotId: string | null, slots: SaveSlotMeta[] }`.
   - `endofeon:slot:<slotId>` — `SaveFile` каждого героя.
   - Старый ключ `endofeon:save` мигрируется в слот при первом `init()` (обёрнуть в мета с дефолтным классом, `migrateSave` до v2).
2. **Управление слотами — в `saveManager.ts`** (чистые функции + константы ключей), I/O — в сторе. UI не знает про ключи и структуру.
3. **Классы**: реестр `HERO_CLASSES` в `src/engine/data/classes.ts`; `HeroClassId = string` (без union). Незнакомый `classId` в сейве → fallback на дефолтный класс (`getHeroClass`).
4. **Новая игра через движок**: команда `newGame { heroName, classId }` — состояние с бонусами класса создаёт только движок (реестр в engine). Воркер сразу после этого шлёт событие `saved`, стор персистит в слот.
5. **«Продолжить»** = слот с максимальным `lastPlayedEpochMs`; оффлайн-прогресс уже считается в `engine.load()` по `savedAtEpochMs`.
6. **Автосейв** (новое, необходимо для корректности «Продолжить»): стор сейвит при `visibilitychange → hidden` и раз в 30 c при `status === 'running'`.
7. **Удаление**: только из списка на title-экране, двухшаговое подтверждение инлайн (без `window.confirm`).

## Изменения типов (контракты)

### `src/engine/data/classes.ts` (новый файл)
```ts
import type { StatKey } from '../systems/stats'

export type HeroClassId = string

export interface HeroClassDefinition {
  readonly id: HeroClassId
  readonly name: string            // «Воин», «Чародейка», «Лучник»
  readonly description: string
  readonly startingStats: Readonly<Partial<Record<StatKey, number>>> // flat-бонусы
  readonly accentColor: string     // hex (для inline-style; динамические tailwind-классы небезопасны)
  readonly iconName: string        // 'Sword' | 'Sparkles' | 'Bow' | …
}

export const HERO_CLASSES: readonly HeroClassDefinition[]
export const DEFAULT_CLASS_ID: HeroClassId
export function getHeroClass(id: HeroClassId): HeroClassDefinition // fallback → DEFAULT
export function getHeroClassList(): readonly HeroClassDefinition[]
```
Стартовые данные (только `damage` потребляется боем сейчас; остальные StatKey — задел под конвейер):
- `warrior` «Воин» — `{ damage: 2 }`, accent `#b91c1c`, иконка `Sword`;
- `sorceress` «Чародейка» — `{ damage: 5 }`, accent `#7c3aed`, иконка `Sparkles`;
- `archer` «Лучник» — `{ damage: 3, critChance: 5 }`, accent `#059669`, иконка `Bow`.

### `src/engine/types/game.ts`
В `GameState` добавить: `heroName: string`, `classId: HeroClassId`.

### `src/engine/types/save.ts`
- `SerializedGameState`: добавить `heroName: string`, `classId: string`.
- Новое:
```ts
export interface SaveSlotMeta {
  slotId: string
  heroName: string
  classId: string
  level: number              // для списка героев без чтения блобов
  createdAtEpochMs: number
  lastPlayedEpochMs: number
  playtimeSeconds: number
}
export interface SaveSlotIndex {
  saveVersion: number
  activeSlotId: string | null
  slots: SaveSlotMeta[]
}
```

### `src/engine/types/protocol.ts`
В `EngineCommand` добавить: `{ readonly type: 'newGame'; readonly heroName: string; readonly classId: string }`. События не меняются (`saved` переиспользуется).

## Изменения в engine

### `src/engine/core/saveManager.ts`
- `CURRENT_SAVE_VERSION = 2`; миграция `1 → 2`: добавить `heroName: 'Странник'`, `classId: DEFAULT_CLASS_ID` (стейт не пересчитывать).
- `createInitialState(hero: { heroName: string; classId: HeroClassId }): GameState` — подставляет имя/класс.
- `serializeState` / `deserializeState` — поля героя.
- Чистые функции слотов + константы:
  - `SLOT_INDEX_STORAGE_KEY = 'endofeon:slots'`, `slotStorageKey(slotId)`, `LEGACY_SAVE_STORAGE_KEY = 'endofeon:save'`;
  - `createSlotIndex()`, `createSlotMeta(heroName, classId): SaveSlotMeta`;
  - `parseSlotIndex(raw: unknown): SaveSlotIndex | null` (валидация по образцу `isSaveFile` из стора);
  - `sortSlotsByLastPlayed(slots)`, `findLastActiveSlot(index): SaveSlotMeta | null`;
  - `upsertSlotMeta(index, meta)`, `removeSlotFromIndex(index, slotId): SaveSlotIndex`.

### `src/engine/core/gameEngine.ts`
- Метод `newGame(heroName, classId)`: stop loop → `state = createInitialState(...)` → start (status `running`).
- `load()` без изменений (миграция + оффлайн уже есть).

### `src/engine/math/formulas.ts` + `src/engine/systems/combat.ts`
- `playerDamage(level: number, flatDamageBonus: Decimal = new Decimal(0))`.
- В `tickCombat` передать `getHeroClass(state.classId).startingStats['damage'] ?? 0`.

### `src/worker/game.worker.ts`
- Case `'newGame'`: `engine.newGame(...)`; затем `postEvent({ type: 'saved', save: engine.save() })` (стор сразу персистит новый слот).

## Изменения в store (`src/store/gameStore.ts`)

- Новое состояние: `screen: 'title' | 'game'`, `slots: SaveSlotMeta[]`, `activeSlotId: string | null`.
- `init()`: НЕ стартовать движок автоматически. Прочитать индекс; если индекса нет, но есть legacy-сейв — мигрировать в слот (default-класс), удалить старый ключ. `screen = 'title'`. Зарегистрировать автосейв (visibilitychange + interval 30 c).
- `startNewGame(heroName, classId)`: `slotId = crypto.randomUUID()` (fallback `Date.now().toString(36) + Math.random()`), создать мета, `activeSlotId`, поставить `screen='game'` после подтверждения, отправить `newGame`.
- `continueGame()`: `findLastActiveSlot` → `loadSlot(slotId)`.
- `loadSlot(slotId)`: прочитать блоб, валидация `isSaveFile`; при битом блобе — удалить слот из индекса и блоб, обновить список; иначе `postMessage({type:'load'})`, обновить `lastPlayedEpochMs`, `screen='game'`.
- `deleteSlot(slotId)`: удалить блоб + мета из индекса; если это активный слот — сбросить `activeSlotId`.
- Обработчик `saved`: писать блоб по `slotStorageKey(activeSlotId)`, обновлять в мета `playtimeSeconds = snapshot.elapsedSeconds`, `level = snapshot.player.level`, `lastPlayedEpochMs = Date.now()`, персистить индекс.
- `reset()`: убрать удаление сейвов из `localStorage` (сейв-данные больше не принадлежат «текущей сессии»); оставить только сброс движка. Опционально добавить `exitToTitle()` (pause + save + `screen='title'`) — в UI пока не выводится.

## Новые файлы UI

### `src/ui/TitleScreen.tsx`
- Фон: `min-h-screen bg-zinc-950` + оверлей с радиальным свечением: `bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.08),transparent_60%)]`.
- Заголовок `END OF EON`: `text-6xl font-black tracking-[0.2em]`, градиент `bg-gradient-to-b from-amber-200 via-amber-400 to-amber-700 bg-clip-text text-transparent` + `drop-shadow`. Подзаголовок: одна строка лора в стиле dark fantasy (точный текст — на усмотрение имплементатора, например «Последний рассвет перед тем, как поглотит тьма»).
- Колонка кнопок фикс. ширины `w-64`, иконки lucide (`Plus`/`Sparkles` — Новая игра, `Play` — Продолжить, `Users` — Выбрать героя), стиль: `border border-zinc-800 bg-zinc-900/90 hover:border-amber-500/60 hover:bg-zinc-900 transition-colors`; disabled: `opacity-40 cursor-not-allowed` («Продолжить» и «Выбрать героя» — при `slots.length === 0`).

### `src/ui/NewHeroModal.tsx`
- Оверлей `fixed inset-0 bg-black/70`, карточка `zinc-900/95 border border-amber-500/30`.
- Инпут имени (`zinc-950 bg`, рамка `zinc-800 focus:border-amber-500/60`), trim, max 24 символа; кнопка «Создать» disabled при пустом имени.
- Сетка карточек классов: `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[55vh] overflow-y-auto`, рендер из `getHeroClassList()`. Карточка: иконка (резолв `iconName` через `Record<string, LucideIcon>` с fallback `User`), название, описание, чипы стартовых статов, выбранный класс — рамка акцентным цветом через inline `style={{ borderColor }}`.

### `src/ui/HeroSelectModal.tsx`
- Список слотов (отсортированы по `lastPlayedEpochMs`): иконка класса, имя, класс, уровень, «время в игре» через существующий `formatDuration(playtimeSeconds)`.
- Кнопки: «Играть» (amber-500) → `loadSlot`; «Удалить» (red-700, приглушённая) — двухшаговое подтверждение инлайн («Удалить?» → «Подтвердить»).
- Пустое состояние не показывается (кнопка входа disabled), но guard на `slots.length === 0` добавить.

### `src/ui/App.tsx`
- Селектор `screen`: `'title'` → `<TitleScreen />` (внутри него модалки), `'game'` → существующая оболочка (ControlBar + StatsPanel). `init()` остаётся в `useEffect`.

## Обновление `docs/ARCHITECTURE.md` (выполняет имплементатор — в plan-mode документация не редактируется)

Добавить/обновить разделы:
1. **Экраны**: `gameStore.screen: 'title' | 'game'`; title — единственная точка входа, движок стартует только при `newGame`/`loadSlot`.
2. **Слои/данные**: `src/engine/data/classes.ts` — реестр `HeroClassDefinition` (`HeroClassId = string`, fallback-класс), иконки резолвит UI с fallback.
3. **Сейвы и слоты**: ключи `endofeon:slots` (индекс) и `endofeon:slot:<id>` (блоб); чистый API слотов в `saveManager.ts`; миграция legacy-сейва v1→v2 при первом запуске; автосейв (hidden + 30 c).
4. **Поток данных**: добавить ветку `newGame`: UI → store → worker → `engine.newGame` → `saved` → store персистит слот.
5. **Инварианты**: дополнить — список героев/слотов управляется только на уровне saveManager/store, UI не знает ключей хранилища; `saveVersion: 2`.

## Edge cases / миграции

- Legacy `endofeon:save` (v1) → слот с дефолтным классом при первом `init()`, старый ключ удалить.
- Битый/отсутствующий блоб слота → слот вычищается из индекса, список обновляется.
- Неизвестный `classId` в сейве → `getHeroClass` возвращает дефолтный класс.
- Удаление активного слота с title → сброс `activeSlotId`; следующий «Продолжить» берёт следующий по свежести.
- Конкурентные вкладки не обрабатываются (как и сейчас) — вне скоупа.

## Порядок работ (чеклист)

1. `src/engine/data/classes.ts` (реестр + хелперы).
2. Типы: `game.ts`, `save.ts`, `protocol.ts`.
3. `saveManager.ts`: v2 + миграция, `createInitialState(hero)`, serialize/deserialize, функции слотов.
4. `formulas.ts` + `combat.ts` (бонус урона класса).
5. `gameEngine.ts` (`newGame`) + `game.worker.ts` (case + `saved` после newGame).
6. `gameStore.ts`: screen/slots/activeSlotId, все экшены, автосейв, миграция legacy.
7. UI: `TitleScreen.tsx`, `NewHeroModal.tsx`, `HeroSelectModal.tsx`, правка `App.tsx`.
8. `docs/ARCHITECTURE.md` — по спеке выше.
9. Проверка: `npm run build` (tsc strict + vite), `npm run lint`.

## Валидация

- `npm run build` и `npm run lint` без ошибок (strict, без `any`).
- Ручной флоу: первый запуск → title, «Продолжить»/«Выбрать героя» disabled → «Новая игра» → сетка классов, создание → игра идёт, автосейв срабатывает → перезагрузка → «Продолжить» загружает того же героя с оффлайн-прогрессом → «Выбрать героя» показывает список (имя/класс/уровень/время) → удаление работает с подтверждением → legacy-сейв мигрирует в слот.