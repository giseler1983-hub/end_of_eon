# План: диагностика и устранение чёрного экрана при создании нового героя

## Контекст и результаты предварительного анализа

Система характеристик (план `1798345356978-character-stats-system.md`) реализована полностью.
Заявленный баг: при создании нового героя — чёрный экран с текстом «Движок запускается…»
(это loading-состояние `GameScreen.tsx:11-17`, показывается при `snapshot === null`) и никакого прогресса.

Что уже проверено статически (исчерпывающий анализ всего worker↔store↔engine стека):

1. **Цепочка логически корректна.** Ручная симуляция полного потока: инициализация модуля
   воркера (`new GameEngine` → `createInitialState` → `computeStats`) → команда `newGame` →
   события `saved`/`status`/`snapshot` → `tickCombat` → `getSnapshot`/`serializeStats` —
   не найдено ни одного пути, на котором исключение блокирует доставку снапшота.
   Все 18 ключей `stats.decimal` заполнены (`DECIMAL_STAT_IDS` ≡ ключи `computeStats().decimal`),
   payload снапшота — чистые строки/числа (structured clone безопасен).
2. **Сборка актуальна.** `dist/` (03:55) новее всех правок исходников (последняя 03:54) и
   содержит новый код движка (маркер `respawnSecondsLeft` в `game.worker-Qxjl61Wh.js`).
   Значит `tsc -b && vite build` на финальном коде прошли успешно.
3. **Импорт `Decimal`** (`import { Decimal } from '../math/decimal'` в `classes.ts`) — тот же
   проверенный паттерн, что в старом `stats.ts` последнего рабочего коммита.

Вывод: баг — либо (а) уже устранён последними правками (03:53–03:54), но не перепроверен в
браузере; либо (б) средовой — устаревший кеш Vite (`node_modules/.vite`) / старая вкладка
браузера, где экземпляр Web Worker не был перезапущен (HMR не подменяет живой воркер);
либо (в) рантайм-ошибка, видимая только в консоли браузера.

**Независимо от первопричины найден реальный дефект надёжности:** в `getWorker()`
(`src/store/gameStore.ts:137-149`) есть только слушатель `message`. Если воркер не загрузился
или упал — UI навсегда остаётся на «Движок запускается…» без всякой диагностики.

## Шаги

### 1. Рантайм-верификация движка (headless, без браузера)

Создать временный скрипт `verify-engine.mjs` в корне проекта (после проверки удалить):

```js
import { createServer } from 'vite'

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
})

const { GameEngine } = await server.ssrLoadModule('/src/engine/core/gameEngine.ts')

for (const classId of ['warrior', 'sorceress', 'archer']) {
  const engine = new GameEngine({ tickMs: 50 })
  engine.newGame({ heroName: 'Тест', classId })
  const snap1 = engine.getSnapshot()
  console.log(classId, 'after newGame:', JSON.stringify(snap1))
  await new Promise((resolve) => setTimeout(resolve, 2500))
  const snap2 = engine.getSnapshot()
  console.log(classId, 'after 2.5s:', JSON.stringify(snap2))
  const save = engine.save()
  engine.load(save)
  console.log(classId, 'after load:', JSON.stringify(engine.getSnapshot()))
}

await server.close()
```

Запуск из корня проекта: `node verify-engine.mjs`.

Критерии успеха для каждого класса:
- `getSnapshot()` после `newGame` не бросает; `stats.decimal` — 18 ключей, `percent` — 11, `rate` — 3;
  `player.hp === player.hpMax`, `player.mp === player.mpMax`.
- После 2.5 с: `statistics.monstersKilled` > 0 (бой идёт), HP игрока меняется.
- Раунд-трип `save()` → `load()` сохраняет `statistics.monstersKilled`; HP/MP восстановлены полными.

Результат: **пройдено** → движок корректен, переходить к шагу 3 (баг средовой/браузерный).
**Упало** → стек-трейс указывает точное место; чинить движок (шаг 2), повторить шаг 1.

### 2. (Только если шаг 1 упал) Исправление ошибки в движке

Правки по правилам AGENTS.md: без `any` и `as unknown as`, `import type` для типов
(`verbatimModuleSyntax`), без parameter properties (`erasableSyntaxOnly`), коэффициенты —
только в `src/engine/data/balance.ts`, после каждого файла — `npx tsc -b`.

### 3. Устранение дефекта диагностики воркера (независимо от исхода шага 1)

`src/store/gameStore.ts`:
- В интерфейс `GameStore` добавить поле `engineError: string | null` (начальное значение `null`).
- В `getWorker()` после создания воркера добавить слушатели:
  - `created.addEventListener('error', (event) => { console.error('[game worker]', event); useGameStore.setState({ engineError: event.message || 'Ошибка загрузки игрового воркера' }) })`;
  - `created.addEventListener('messageerror', ...)` — аналогично.
- В `startNewGame` и `loadSlotInternal` перед `postMessage` сбрасывать `engineError: null`
  (в том же `setState`, где ставится `screen: 'game'`).

`src/ui/game/GameScreen.tsx`:
- Считать `engineError` из стора (атомарный селектор).
- Если `snapshot === null` и `engineError !== null` — вместо «Движок запускается…» показать
  текст ошибки (статические классы, например `text-red-400`; инвариант 8 — только статические
  Tailwind-классы, без динамической конкатенации).
- Если `snapshot === null` и `engineError === null` — текущий loading-текст без изменений.

### 4. Проверка в чистом окружении

1. Остановить dev-сервер; удалить кеш `node_modules/.vite` (если существует); `npm run dev`.
2. Открыть приложение в НОВОЙ вкладке (старые вкладки с живым воркером не использовать),
   жёсткая перезагрузка (Ctrl+Shift+R).
3. Создать героя (проверить все три класса) → игровой экран должен загрузиться; бой идёт:
   «Убито монстров» растёт, HP/MP и характеристики на вкладке «Информация» живые.
4. «К выбору героя» → загрузка слота → работает; сохранение v2 мигрирует
   (`kills` → `statistics.monstersKilled`), HP/MP при загрузке полные.
5. Production-путь: `npm run build` → `npm run preview` → повторить п.3–4.
6. Если баг воспроизводится в чистом окружении — новая надпись `engineError` и вывод
   `console.error` в консоли укажут первопричину (ошибка загрузки воркера vs рантайм-исключение);
   устранить по шагу 2.

### 5. Финальная проверка

- `npm run lint` и `npm run build` — без ошибок.
- `node verify-engine.mjs` — ещё раз после всех правок (если скрипт ещё нужен) либо удалить скрипт.
- Удалить временный `verify-engine.mjs`.

## Риски и заметки

- Если баг окажется средовым (устаревший кеш/вкладка), единственное изменение кода —
  харденинг из шага 3; пользователю достаточно чистого перезапуска (шаг 4).
- HMR не гарантирует подмену живого экземпляра Web Worker — после любых правок движка в
  dev-режиме обязательна полная перезагрузка страницы.
- Харденинг из шага 3 меняет форму стора (`engineError`) — это additive-поле, на протокол
  воркера и сейвы не влияет.
- Воркер по-прежнему не имеет watchdog-таймаута («воркер жив, но молчит»); по результатам
  анализа такого сценария в коде нет, watchdog не добавляем (YAGNI).

## Вне рамок

Система локаций, оффлайн-прогресс и стратегии, престиж, экипировка как источник модификаторов
(как и в плане системы характеристик). Изменение баланса и чисел — не требуется.