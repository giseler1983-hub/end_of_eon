import { Pause, Play, RotateCcw, Save } from 'lucide-react'
import { useGameStore } from '@/store/gameStore'

const buttonClass =
  'inline-flex items-center gap-2 rounded-md border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-sm text-zinc-100 transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40'

export function ControlBar() {
  const status = useGameStore((state) => state.status)
  const start = useGameStore((state) => state.start)
  const pause = useGameStore((state) => state.pause)
  const reset = useGameStore((state) => state.reset)
  const saveGame = useGameStore((state) => state.saveGame)

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className={buttonClass}
        onClick={start}
        disabled={status === 'running'}
      >
        <Play size={16} />
        Запустить
      </button>
      <button
        type="button"
        className={buttonClass}
        onClick={pause}
        disabled={status !== 'running'}
      >
        <Pause size={16} />
        Пауза
      </button>
      <button type="button" className={buttonClass} onClick={reset}>
        <RotateCcw size={16} />
        Сброс
      </button>
      <button type="button" className={buttonClass} onClick={saveGame}>
        <Save size={16} />
        Сохранить
      </button>
    </div>
  )
}