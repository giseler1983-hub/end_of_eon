import { useEffect } from 'react'
import { useGameStore } from '@/store/gameStore'
import { GameScreen } from './game/GameScreen'
import { HeroSelectScreen } from './HeroSelectScreen'
import { TitleScreen } from './TitleScreen'

export function App() {
  const init = useGameStore((state) => state.init)
  const screen = useGameStore((state) => state.screen)

  useEffect(() => {
    init()
  }, [init])

  if (screen === 'title') {
    return <TitleScreen />
  }

  if (screen === 'heroSelect') {
    return <HeroSelectScreen />
  }

  return <GameScreen />
}