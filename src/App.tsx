import { useEffect } from 'react';
import { TopBar } from './components/topbar/TopBar';
import { StoryPlayer } from './components/player/StoryPlayer';
import { QuickEditorDrawer } from './components/editor/QuickEditorDrawer';
import { useWrapStore } from './store/useWrapStore';

export function App() {
  const syncFromHash = useWrapStore((s) => s.syncFromHash);

  useEffect(() => {
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [syncFromHash]);

  return (
    <div className="flex min-h-screen flex-col bg-[#08080c] text-white">
      <TopBar />
      <main className="flex flex-1 flex-col">
        <StoryPlayer />
      </main>
      <QuickEditorDrawer />
    </div>
  );
}

export default App;
