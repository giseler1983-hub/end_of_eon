# План: Трёхколоночный игровой экран (персонаж / мир + экипировка / инвентарь) + XP-бар

Каркас основного экрана в стиле тёмного фэнтези: навигация по вкладкам, слоты экипировки,
инвентарная сетка, привязка к базовым данным героя из стора. Без новой игровой логики.

## Контекст (текущее состояние)

- `App.tsx`: `screen: 'title' | 'game'`; игровой режим — инлайн-оболочка (`max-w-2xl`) с `ControlBar` + `StatsPanel`.
- `UiSnapshot` (`src/engine/types/snapshot.ts`) не содержит `heroName` / `classId` (они есть в `GameState`, строит `gameEngine.getSnapshot()`).
- Реестр классов `src/engine/data/classes.ts` (`getHeroClass` с fallback), UI-резолвер иконок `src/ui/heroIcons.ts`, форматтеры `src/ui/format.ts` (`formatDecimal`, `formatDuration`).
- `expToNextLevel(level)` (`src/engine/math/formulas.ts`), `enemyMaxHp(STARTER_ENEMY, kills)` — чистые функции; опыт в бою сбрасывается при левелапе (`combat.ts`), т.е. `exp` — прогресс до следующего уровня.
- `ItemSlot` в `src/engine/systems/items.ts` больше нигде не используется (`ITEM_TEMPLATES` пуста) — можно заменить на новый канонический тип.
- `removeSlotFromIndex` (`saveManager.ts`) уже сбрасывает `activeSlotId` при удалении активного слота.
- Стиль/претеденты: Tailwind v4 (`@import "tailwindcss"`), палитра zinc-950 + amber-акценты, заголовки `uppercase tracking-widest`, акцентный цвет класса через inline-style (динамические tailwind-классы небезопасны).
- TS строгий: `erasableSyntaxOnly` (без enums — только union), `verbatimModuleSyntax` (`import type`), `noUnusedLocals/Parameters`, алиас `@/` → `src/`.

## Ключевые решения

1. **Кнопка возврата** (решение пользователя): отдельный экран выбора героя.
   `GameScreen = 'title' | 'heroSelect' | 'game'`. Экшен стора `exitToHeroSelect()`
   (postMessage `save` + `pause`, затем `screen: 'heroSelect'`) и `returnToTitle()`.
   Список героев выносится из `HeroSelectModal` в общий компонент `HeroSlotList`
   (модалка на title продолжает работать через него).
2. **`UiSnapshot` += `heroName: string`, `classId: HeroClassId`** — персонаж-панель читает
   всё из одного живого источника (имя/класс из стейта, уровень/опыт — актуальные).
   Сейвы не затрагиваются (снапшот не персистится), миграции не нужны. Воркер не меняется.
3. **`EquipmentSlotId`** — канонический union из 11 слотов в `src/engine/types/equipment.ts`;
   заменяет `ItemSlot` в `systems/items.ts` (`ItemTemplate.slot: EquipmentSlotId`).
   Уникальные id `ringLeft` / `ringRight` — на будущее `Record<slotId, item>` без коллизий.
4. **Таблица слотов и раскладка Paper Doll — presentation-данные UI**:
   `src/ui/game/equipmentSlots.ts` с `Readonly<Record<EquipmentSlotId, …>>`
   (строго типизированный список: полнота ключей контролируется типом).
5. **Типы вкладок UI — чистые union в `src/store/gameStore.ts`** (по требованию ТЗ):
   `CharacterPanelTab`, `WorldPanelTab`, `InventoryCategory`. Состояние активной вкладки —
   локальный `useState` в панели (UI-состояние, не персистится).
6. **Состояния экипировки в сторе пока нет** — все слоты рендерятся пустыми ячейками (каркас).
7. **Инвентарная сетка 6×10** (60 ячеек), константы `INVENTORY_COLS` / `INVENTORY_ROWS`
   в `InventoryPanel.tsx` (layout-константа UI, не баланс).
8. **Манекен в арене**: текущий тестовый бой остаётся; max HP врага вычисляется в UI
   через чистую функцию движка `enemyMaxHp(STARTER_ENEMY, snapshot.kills)` — доп. изменений
   в движке не требуется.
9. **`StatsPanel.tsx` удаляется**: `StatCard` извлекается в `src/ui/game/StatCard.tsx`
   (база статов переезжает во вкладку «Информация» персонажа), `ControlBar` переиспользуется
   в арене (путь не меняется).

## Контракты

### `src/engine/types/equipment.ts` (новый)

```ts
export type EquipmentSlotId =
  | 'helm'      // Шлем
  | 'amulet'    // Амулет
  | 'weapon'    // Оружие (высокий слот)
  | 'chest'     // Броня (высокий слот)
  | 'offhand'   // Второй слот: оружие / щит / колчан / оберег (высокий слот)
  | 'ringLeft'  // Кольцо (левое)
  | 'belt'      // Пояс
  | 'ringRight' // Кольцо (правое)
  | 'gloves'    // Перчатки
  | 'legs'      // Поножи / юбка / штаны (высокий слот)
  | 'boots'     // Ботинки
```

### `src/engine/types/snapshot.ts`

`UiSnapshot` += `heroName: string` и `classId: HeroClassId`
(`import type { HeroClassId } from '../data/classes'`).

### `src/engine/systems/items.ts`

Удалить `ItemSlot`; `ItemTemplate.slot: EquipmentSlotId`
(`import type { EquipmentSlotId } from '../types/equipment'`).

### `src/engine/core/gameEngine.ts`

`getSnapshot()` += `heroName: this.state.heroName`, `classId: this.state.classId`.

### `src/store/gameStore.ts`

```ts
export type GameScreen = 'title' | 'heroSelect' | 'game'

// Типы вкладок UI (чистые типы, состояние — локальный useState в панелях)
export type CharacterPanelTab = 'info' | 'activeSkills' | 'passiveSkills'
export type WorldPanelTab = 'location' | 'actMap' | 'actList'
export type InventoryCategory = 'items' | 'skillRunes' | 'effectRunes' | 'upgrades'
```

Экшены в `GameStore`:
- `exitToHeroSelect(): void` — `getWorker().postMessage({ type: 'save' })`, затем
  `{ type: 'pause' }` (воркер обрабатывает последовательно), `setState({ screen: 'heroSelect' })`.
  Событие `saved` обрабатывается независимо от экрана (`handleEngineEvent` не проверяет screen),
  `activeSlotId` остаётся — слот корректно персистится.
- `returnToTitle(): void` — `setState({ screen: 'title' })`.

## Структура UI

### Новые файлы `src/ui/game/`

- **`GameScreen.tsx`** — оболочка: `h-screen w-full overflow-hidden flex flex-col`,
  строка `flex min-h-0 flex-1` из трёх колонок + нижний `ExperienceBar` (`shrink-0`).
  Колонки: левая `w-[24%] min-w-[300px]`, центр `flex-1 min-w-0` (внутри: `WorldPanel`
  `flex-1 min-w-0` + `EquipmentDoll` `w-72 xl:w-80 shrink-0 border-l border-zinc-800`),
  правая `w-[24%] min-w-[300px]`. Гвард: `snapshot === null` → центрированный loader
  «Движок запускается…» (по образцу StatsPanel).
- **`CharacterPanel.tsx`** — `flex flex-col min-h-0`:
  1. Верхний блок: имя (`snapshot.heroName`, крупно `text-2xl font-bold`) + кнопка возврата
     (`Users`/`ArrowLeft` иконка, «К выбору героя») → `exitToHeroSelect()`.
  2. Блок класса: иконка (`resolveClassIcon(getHeroClass(snapshot.classId).iconName)`,
     цвет акцента inline), название архетипа, «Уровень N» (`snapshot.player.level`, живой).
  3. `TabBar` из 3 вкладок («Информация», «Активные умения», «Пассивные умения»;
     `text-xs`, при узкой колонке допустим перенос/горизонтальная прокрутка).
  4. Контент `flex-1 min-h-0 overflow-y-auto`:
     - `info` — сетка `StatCard` из стора: уровень, опыт, золото, убийства, время игры
       (`formatDuration`), статус (`running`/`paused`);
     - `activeSkills` / `passiveSkills` — `PanelPlaceholder` (заглушка-контейнер).
- **`WorldPanel.tsx`** — `TabBar` из 3 вкладок («Текущая локация», «Карта акта»,
  «Список актов»):
  - `location` (по умолчанию) — арена/манекен: имя врага (`STARTER_ENEMY.name`),
    HP-бар `snapshot.enemyHp / enemyMaxHp(STARTER_ENEMY, snapshot.kills)`, счётчик убийств,
    подпись «Тренировочный манекен»; ниже — существующий `ControlBar` (запуск/пауза/сброс/сейв);
  - `actMap` / `actList` — `PanelPlaceholder` («Карта акта» / «Список актов» — в разработке).
- **`EquipmentDoll.tsx`** — заголовок «Экипировка»; CSS-grid через inline
  `gridTemplateAreas` (классическое ARPG-расположение, высокий слот — `legs` на 2 строки):

  ```
  ".      helm   amulet"
  "weapon chest  offhand"
  "ringLeft belt  ringRight"
  "gloves legs   boots"
  ".      legs   ."
  ```

  Строки: компактная / высокая / компактная / средняя+средняя (пропорции на усмотрение
  имплементатора, например `56px 128px 56px 64px 64px`). Каждая ячейка — пустая тёмная
  позиция: `bg-zinc-950 border border-zinc-800`, иконка + подпись слота,
  hover-подсветка `hover:border-amber-500/50 hover:bg-zinc-900 transition-colors`.
  Рендер из `EQUIPMENT_SLOTS` + раскладки (не хардкодить в JSX).
- **`equipmentSlots.ts`** — `EQUIPMENT_SLOTS: Readonly<Record<EquipmentSlotId, EquipmentSlotView>>`
  где `EquipmentSlotView = { label: string; iconName: string }`.
  Подписи: Шлем, Амулет, Оружие, Броня, Второй слот, Кольцо (×2), Пояс, Перчатки, Поножи, Ботинки.
  Иконки (кандидаты lucide, резолвится через `Record<string, LucideIcon>` с fallback —
  образец `heroIcons.ts`): helm `HardHat`, amulet `Gem`, weapon `Sword`, chest `Shirt`,
  offhand `Shield`, ringLeft/ringRight `Circle`, belt `Link`, gloves `Hand`, legs `PersonStanding`,
  boots `Footprints` (fallback `Package`). Здесь же константа строки `gridTemplateAreas`.
- **`TabBar.tsx`** — generic-переключатель:
  `TabDef<T extends string> = { id: T; label: string }`,
  props: `tabs: readonly TabDef<T>[]`, `active: T`, `onSelect: (id: T) => void`.
  Активная вкладка: `text-amber-200 border-amber-500/60`; неактивные: `text-zinc-500
  border-transparent hover:text-zinc-300`. Используется всеми тремя панелями.
- **`PanelPlaceholder.tsx`** — заглушка-экран: иконка + заголовок + текст по центру
  (`text-zinc-500`), для вкладок умений, карты акта, списка актов.
- **`StatCard.tsx`** — извлечён из `StatsPanel` без изменений
  (`{ label: string; value: string }`).
- **`InventoryPanel.tsx`** — `flex flex-col min-h-0`:
  заголовок «Инвентарь»; переключатель 4 категорий (`grid grid-cols-2 gap-1`,
  «Вещи» / «Руны умений» / «Руны эффектов» / «Улучшения», тип `InventoryCategory`);
  сетка `grid grid-cols-6 gap-1.5` из 60 ячеек (`INVENTORY_COLS = 6`, `INVENTORY_ROWS = 10`),
  ячейка `aspect-square rounded bg-zinc-950 border border-zinc-800/70
  hover:border-amber-500/40 transition-colors`, контейнер `flex-1 min-h-0 overflow-y-auto`.
- **`ExperienceBar.tsx`** — нижняя полоса `shrink-0 border-t border-zinc-800 h-12 px-4
  flex items-center gap-4`: «Уровень N»; полоса `flex-1 h-2.5 rounded-full bg-zinc-800`
  с fill `bg-gradient-to-r from-amber-500 to-amber-300`, ширина = процент
  `snapshot.player.exp / expToNextLevel(level)` (через `break_eternity.js` по образцу
  `format.ts`, clamp 0..100, guard `Number.isFinite`); справа текст
  «`formatDecimal(exp)` / `formatDecimal(next)` · `pct%`».

### Изменяемые файлы

- **`src/ui/HeroSlotList.tsx`** (новый) — список слотов, извлечённый из `HeroSelectModal`
  (строка: иконка класса, имя, класс · уровень · время, кнопки «Играть» / «Удалить»
  с двухшаговым подтверждением, пустое состояние). Props:
  `onPlay(slotId)`, `onDelete(slotId)`, `emptyText?: string`. Внутреннее состояние
  подтверждения — внутри компонента.
- **`src/ui/HeroSelectModal.tsx`** — рендерит `HeroSlotList`
  (`onPlay` = `loadSlot` + `onClose`, `onDelete` = `deleteSlot`).
- **`src/ui/HeroSelectScreen.tsx`** (новый) — полноэкранная страница в стиле `TitleScreen`
  (zinc-950 + радиальное свечение): заголовок «Выбор героя», `HeroSlotList`
  (`onPlay` = `loadSlot` — экран переключается автоматически), кнопка «Назад» →
  `returnToTitle()`.
- **`src/ui/App.tsx`** — `'title'` → `TitleScreen`; `'heroSelect'` → `HeroSelectScreen`;
  `'game'` → `GameScreen` (из `./game/GameScreen`).
- **`src/ui/StatsPanel.tsx`** — удалить.

## Обновление `docs/ARCHITECTURE.md` (выполняет имплементатор — в plan-mode документация не редактируется)

1. **Слои**: `engine/types/` += `equipment.ts` (`EquipmentSlotId` — единственный источник
   истины о слотах для `items.ts` и UI-панели экипировки); `UiSnapshot` += `heroName`/`classId`;
   `src/ui/` += каталог `game/` (GameScreen, CharacterPanel, WorldPanel, EquipmentDoll,
   equipmentSlots, InventoryPanel, ExperienceBar, TabBar, PanelPlaceholder, StatCard),
   `HeroSelectScreen`, `HeroSlotList`.
2. **Экраны**: `screen: 'title' | 'heroSelect' | 'game'`; игровой экран — три колонки
   (~24% / ~50% / ~24%, `100vh`, без прокрутки страницы, внутренние скроллы) + нижний XP-бар;
   возврат из игры — `exitToHeroSelect()` (save + pause) и `returnToTitle()`.
3. **Инварианты**: типы вкладок UI объявлены в `gameStore.ts`, состояние вкладок — локальное;
   Paper Doll и инвентарь — пустые каркасные сетки (состояние экипировки/инвентаря ещё не введены).

## Edge cases

- `snapshot === null` (движок ещё не прислал снапшот) → `GameScreen` показывает loader,
  панели не рендерятся.
- Неизвестный `classId` → `getHeroClass` возвращает дефолтный класс (существующий fallback).
- Удаление активного слота на экране выбора → `removeSlotFromIndex` сбрасывает `activeSlotId`
  (уже реализовано); движок к этому моменту на паузе, событий `saved` нет — блоб не перезапишется.
- Большие `Decimal` в проценте XP → `toNumber()` + `Number.isFinite` guard (как в `formatDecimal`).
- `exitToHeroSelect()`: команды `save`/`pause` ставятся в очередь воркера последовательно,
  `saved`-событие обрабатывается стором независимо от текущего экрана.
- `reset()` в `ControlBar` по-прежнему сбрасывает движок к дефолтному герою — существующее
  поведение, вне скоупа этого плана.
- Адаптив: целевая область — десктоп; при узких колонках вкладки `TabBar` допускают
  перенос/прокрутку, колонки защищены `min-w`.

## Порядок работ (чеклист; более 3 файлов — правки последовательно, с проверкой типов)

1. `src/engine/types/equipment.ts` (новый) + `snapshot.ts` + `systems/items.ts`.
2. `gameEngine.ts` — `getSnapshot()` += поля героя. Проверка: `npm run build`.
3. `gameStore.ts` — union-типы (`GameScreen`, вкладки), экшены `exitToHeroSelect` / `returnToTitle`.
4. UI-мелочи: `src/ui/game/TabBar.tsx`, `PanelPlaceholder.tsx`, `StatCard.tsx`, `equipmentSlots.ts`.
5. Панели: `CharacterPanel.tsx`, `WorldPanel.tsx`, `EquipmentDoll.tsx`, `InventoryPanel.tsx`,
   `ExperienceBar.tsx`, `GameScreen.tsx`.
6. `HeroSlotList.tsx` + рефактор `HeroSelectModal.tsx` + `HeroSelectScreen.tsx` + `App.tsx`
   + удаление `StatsPanel.tsx`.
7. `docs/ARCHITECTURE.md` — по спеке выше.
8. Финальная проверка: `npm run build`, `npm run lint`.

## Валидация

- `npm run build` (tsc strict + vite) и `npm run lint` без ошибок; нет `any`, enums,
  `import type` для типов, все файлы компилируются.
- Ручной флоу: title → «Новая игра» → игровой экран: три колонки + XP-бар, страница не
  скроллится, внутренние области скроллятся; вкладки переключаются во всех трёх панелях;
  «Текущая локация» — манекен работает (HP убывает, убийства растут, XP-бар заполняется и
  сбрасывается на левелапе); «К выбору героя» → экран выбора (движок на паузе, слот сохранён)
  → «Играть» загружает героя и возвращает в игру; «Удалить» с подтверждением; «Назад» → title;
  модалка «Выбрать героя» на title работает как раньше; пустые слоты экипировки и ячейки
  инвентаря подсвечиваются при наведении; все 11 слотов и 60 ячеек инвентаря отрисованы.