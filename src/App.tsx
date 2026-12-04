import { lazy, Suspense, useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { TopBar } from './components/topbar/TopBar';
import { StoryPlayer } from './components/player/StoryPlayer';
import { Footer } from './components/footer/Footer';
import { useWrapStore } from './store/useWrapStore';
import { TRANSLATIONS } from './i18n/translations';
import { isEmbedMode } from './utils/shareUrl';

const QuickEditorDrawer = lazy(() =>
  import('./components/editor/QuickEditorDrawer').then((m) => ({
    default: m.QuickEditorDrawer,
  }))
);

export function App() {
  const syncFromHash = useWrapStore((s) => s.syncFromHash);
  const projectTitle = useWrapStore((s) => s.project.title);
  const locale = useWrapStore((s) => s.locale);
  const isEditorOpen = useWrapStore((s) => s.isEditorOpen);
  const embedMode = isEmbedMode();

  useEffect(() => {
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [syncFromHash]);

  useEffect(() => {
    document.title = `${projectTitle} | OneWrap`;
  }, [projectTitle]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', TRANSLATIONS[locale].seoDescription);
  }, [locale]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col bg-[#08080c] text-white">
        {!embedMode && <TopBar />}
        <main className="flex flex-1 flex-col">
          <StoryPlayer />
        </main>
        {!embedMode && <Footer />}
        {!embedMode && isEditorOpen && (
          <Suspense fallback={null}>
            <QuickEditorDrawer />
          </Suspense>
        )}
      </div>
    </MotionConfig>
  );
}

export default App;
