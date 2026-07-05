import { useEffect } from 'react';
import { GameScreen } from './components/GameScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { MenuScreen } from './components/MenuScreen';
import { useGameStore } from './store/gameStore';

export default function App() {
  const screen = useGameStore((s) => s.screen);
  const resume = useGameStore((s) => s.resume);

  // A refresh drops you straight back into the saved game.
  useEffect(() => {
    resume();
  }, [resume]);

  if (screen === 'game') return <GameScreen />;
  if (screen === 'history') return <HistoryScreen />;
  return <MenuScreen />;
}
