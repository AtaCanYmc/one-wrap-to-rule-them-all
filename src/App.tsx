import { lazy, Suspense, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { TopBar } from './components/topbar/TopBar';
import { StoryPlayer } from './components/player/StoryPlayer';
import { Footer } from './components/footer/Footer';
import { useWrapStore } from './store/useWrapStore';
import { TRANSLATIONS } from './i18n/translations';
import { isEmbedMode } from './utils/shareUrl';
import { importWithRetry } from './utils/lazyImport';

const QuickEditorDrawer = lazy(() =>
  importWithRetry(() => import('./components/editor/QuickEditorDrawer')).then((m) => ({
    default: m.QuickEditorDrawer,
  }))
);

export function App() {
  const syncFromHash = useWrapStore((s) => s.syncFromHash);
  const projectTitle = useWrapStore((s) => s.project.title);
  const locale = useWrapStore((s) => s.locale);
  const isEditorOpen = useWrapStore((s) => s.isEditorOpen);
  const embedMode = isEmbedMode();
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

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
      <div className="flex min-h-dvh flex-col bg-[#08080c] text-white lg:h-dvh lg:overflow-hidden">
        {!embedMode && <TopBar />}
        <main className="flex min-h-0 flex-1 flex-col lg:flex-row lg:overflow-hidden">
          <div className="flex min-h-0 flex-1 flex-col">
            <StoryPlayer />
          </div>
          {!embedMode && (isDesktop || isEditorOpen) && (
            <Suspense fallback={null}>
              <QuickEditorDrawer isDesktop={isDesktop} />
            </Suspense>
          )}
        </main>
        {!embedMode && <Footer />}
      </div>
    </MotionConfig>
  );
}

export default App;
