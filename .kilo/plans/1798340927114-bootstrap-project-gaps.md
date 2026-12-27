# План: устранение разрыва между AGENTS.md и текущим состоянием проекта

## Контекст

`AGENTS.md` описывает целевую архитектуру Idle-ARPG (Headless Engine + Web Worker + Zustand + UI), но проект — нетронутый шаблон Vite (React 19 + TS + Tailwind). Аудит показал, что почти ни одно требование AGENTS.md пока не обеспечено технически.

## Найденные пробелы

| # | Требование AGENTS.md | Текущее состояние |
|---|---|---|
| 1 | `break_eternity.js` для больших чисел | **Отсутствует в `package.json`** |
| 2 | TypeScript `strict: true` | `tsconfig.app.json` **не содержит** `"strict": true` |
| 3 | `src/engine/` (core, math, systems, data, types) | Директории нет |
| 4 | `src/worker/` — точка входа Web Worker | Нет |
| 5 | `src/store/` — Zustand-сторы (DTO + команды в воркер) | Нет |
| 6 | `src/ui/` — компоненты React | Нет (только шаблонный `App.tsx` со счётчиком) |
| 7 | `docs/ARCHITECTURE.md` — резюме архитектуры | Файла нет (AGENTS.md ссылается на него) |
| 8 | `src/engine/data/balance.ts` — константы баланса | Нет |

Есть и работает: Vite, React 19, Tailwind v4, Zustand 5, lucide-react, ESLint, алиас `@/` (и в `tsconfig.app.json`, и в `vite.config.ts`).

## Чеклист внедрения (порядок важен)

1. **Зависимости:** `npm install break_eternity.js`.
2. **Строгий режим:** в `tsconfig.app.json` добавить `"strict": true`; убедиться, что `tsc -b` проходит (шаблонный код уже совместим).
3. **Каркас каталогов** с минимальными типизированными файлами-контрактами (каждый компилируется, без `any`, без TODO-заглушек):
   - `src/engine/types/` — `GameState`, `UiSnapshot`, команды/события воркера, `Decimal`-алиасы;
   - `src/engine/core/` — `GameLoop` (фиксированный шаг dt), `EventBus`, `SaveManager` (с `saveVersion` + миграции, сериализация `Decimal` в строки), заготовка `simulateOfflineProgress(seconds)`;
   - `src/engine/math/` — обёртки над `break_eternity.js`, базовые формулы;
   - `src/engine/systems/` — пустые модули-заготовки `combat`, `stats`, `items`, `passives`, `crafting`, `prestige` (экспорт типов и пустых классов/объектов, компилируемых);
   - `src/engine/data/balance.ts` — начальные коэффициенты баланса;
   - `src/worker/game.worker.ts` — создание `GameLoop`, отправка `UiSnapshot` не чаще 5–10 раз/сек;
   - `src/store/gameStore.ts` — Zustand-стор, хранящий `UiSnapshot`, методы отправки команд в воркер;
   - `src/ui/` — минимальный экран-заглушка, показывающий снэпшот из стора.
4. **Точка входа:** `src/main.tsx` рендерит новый `App` из `src/ui/`; шаблонный `App.tsx`/`App.css` удалить.
5. **Документация:** создать `docs/ARCHITECTURE.md` с кратким резюме структуры и потока данных (Worker → snapshot → Zustand → UI).
6. **Проверка:** `npm run build` (`tsc -b && vite build`) и `npm run lint` без ошибок; `npm run dev` — воркер запускается, снэпшоты приходят в UI.

## Риски / решения

- Глубина каркаса: только контракты + работающий цикл/воркер/стор без игровой логики (логика систем — следующие задачи по AGENTS.md). Полноценная боевая/лут-логика не входит в этот план.
- `break_eternity.js` в `engine` импортируется напрямую; в сейвах `Decimal` → string, при загрузке → `Decimal` (требование п. 3.3 AGENTS.md).
- В `engine` запрещены импорты `react`/`zustand`/`lucide-react` и доступ к `window`/`document` — это можно дополнительно усилить ESLint-правилом `no-restricted-imports` (опционально, отдельный шаг).

## Вне объёма работ

- Реализация конкретных игровых систем (бой, предметы, древо пассивок, крафт, престиж).
- Балансировка контента.