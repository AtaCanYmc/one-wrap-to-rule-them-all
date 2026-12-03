import { TopBar } from './components/topbar/TopBar';
import { StoryPlayer } from './components/player/StoryPlayer';
import { QuickEditorDrawer } from './components/editor/QuickEditorDrawer';

export function App() {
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
