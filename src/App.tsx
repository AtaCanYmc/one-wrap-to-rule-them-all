import { lazy, Suspense, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { TopBar } from './components/topbar/TopBar';
import { StoryPlayer } from './components/player/StoryPlayer';
import { Footer } from './components/footer/Footer';
import { useWrapStore } from './store/useWrapStore';
import { TRANSLATIONS } from './i18n/translations';
import { getLandingCopy } from './i18n/landingCopy';
import { isEmbedMode } from './utils/shareUrl';
import { importWithRetry } from './utils/lazyImport';
import { fetchGithubWrap } from './utils/githubWrap';
import { LandingPage } from './components/landing/LandingPage';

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
  const activeView = useWrapStore((s) => s.activeView);
  const setActiveView = useWrapStore((s) => s.setActiveView);
  const setProject = useWrapStore((s) => s.setProject);
  const embedMode = isEmbedMode();
  const isLanding = !embedMode && activeView === 'landing';
  const [urlImportState, setUrlImportState] = useState<{ loading: boolean; error: string | null }>({
    loading: false,
    error: null,
  });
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
    if (window.location.hash.includes('wrap=')) return;
    const params = new URLSearchParams(window.location.search);
    const ghUser = params.get('github')?.trim();
    if (!ghUser) return;
    const rawYear = params.get('year');
    const parsedYear = rawYear && /^\d{4}$/.test(rawYear) ? Number(rawYear) : undefined;
    let cancelled = false;
    setUrlImportState({ loading: true, error: null });
    const { project, locale: currentLocale } = useWrapStore.getState();
    fetchGithubWrap(ghUser, project.themeId, undefined, currentLocale, parsedYear)
      .then((wrap) => {
        if (!cancelled) {
          setProject(wrap);
          setActiveView('studio');
          setUrlImportState({ loading: false, error: null });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setUrlImportState({
            loading: false,
            error: err instanceof Error ? err.message : 'GitHub fetch failed',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [setActiveView, setProject]);

  useEffect(() => {
    document.title = isLanding ? getLandingCopy(locale).pageTitle : `${projectTitle} | OneWrap`;
  }, [isLanding, locale, projectTitle]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', TRANSLATIONS[locale].seoDescription);
  }, [locale]);

  if (isLanding) {
    return (
      <MotionConfig reducedMotion="user">
        <LandingPage />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)] lg:h-dvh lg:overflow-hidden">
        {(urlImportState.loading || urlImportState.error) && (
          <div className="fixed top-14 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/15 bg-zinc-900/95 px-4 py-1.5 text-xs text-zinc-200 shadow-lg backdrop-blur">
            {urlImportState.loading ? (
              <span>Loading GitHub Wrapped...</span>
            ) : (
              <button
                type="button"
                onClick={() => setUrlImportState({ loading: false, error: null })}
                className="text-red-300"
              >
                {urlImportState.error} ×
              </button>
            )}
          </div>
        )}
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
