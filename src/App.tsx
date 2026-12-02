import { useEffect, useState } from 'react';
import { KnowledgeGraph } from './components/KnowledgeGraph';
import { EXPERIMENTS } from './experimentsList';
import { GaltonBoard, type GaltonReplay } from './experiments/GaltonBoard';
import { HiddenPicture } from './experiments/HiddenPicture';
import { MeanShift } from './experiments/MeanShift';
import { NoiseImage } from './experiments/NoiseImage';
import { RandomWalk } from './experiments/RandomWalk';
import { SierpinskiTriangle } from './experiments/SierpinskiTriangle';
import { Silhouette } from './experiments/Silhouette';
import { CourseApp } from './course/CourseApp';
import { StudyLab } from './experiments/StudyLab';
import { ExperimentLessons } from './course/ExperimentLessons';



type View = 'gallery' | 'study' | (typeof EXPERIMENTS)[number]['id'];

const TITLE = 'Порядок из хаоса';

const viewFromHash = (): View => {
  const id = window.location.hash.slice(1);
  if (id === 'study' || id.startsWith('study/')) return id;
  return EXPERIMENTS.some((item) => item.id === id) ? id : 'gallery';
};

function Brand({ onClick }: { onClick: () => void }) {
  return <a className="atlas-brand" href="#" aria-label={TITLE + ' — главная'} onClick={event=>{event.preventDefault();onClick();}}>
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round">
        <path d="M2 25 15 4 30 25Z M6 25 15 9 26 25 M10 25 15 14 22 25 M14 25 15 19 18 25"/>
      </g>
    </svg><span>Матстат</span>
  </a>;
}

export function App() {
  const [view, setView] = useState<View>(viewFromHash);
  const [replay, setReplay] = useState<GaltonReplay | null>(null);

  // Кнопка «Назад» браузера возвращает к галерее; ручная смена адреса тоже работает.
  useEffect(() => {
    const sync = () => setView(viewFromHash());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  const open = (next: View) => {
    if (next === view) return;
    window.history.pushState(null, '', next === 'gallery' ? window.location.pathname + window.location.search : `#${next}`);
    setView(next);
    window.scrollTo({ top: 0 });
  };

  const inSchool = view === 'study' || view.startsWith('study/');
  useEffect(() => { if (inSchool) window.scrollTo({ top: 0 }); }, [view, inSchool]);
  const current = EXPERIMENTS.find((item) => item.id === view);
  // Главная и «#study» — карта знаний: уроки, эксперименты и финальный тест одним графом.
  const home = view === 'gallery' || view === 'study';

  return (
    <div className={['app', home && 'graph-mode', inSchool && !home && (view === 'study/research' ? 'school-mode' : 'course-mode'), home && 'course-mode'].filter(Boolean).join(' ')}>
      <header className="topbar">
        <Brand onClick={() => { open('gallery'); window.scrollTo({top:0}); }} />
      </header>

      {current ? (
        <div className="crumbs crumbs--lessons">
          <button type="button" className="link-button" onClick={() => open('gallery')}>
            ← Карта знаний
          </button>
          <ExperimentLessons id={current.id} />
        </div>
      ) : null}

      <main>
        {home ? <KnowledgeGraph onOpenExperiment={(id) => open(id as View)} /> : null}
        <GaltonBoard active={view === 'galton'} replay={replay} />
        <RandomWalk
          active={view === 'walk'}
          onOpenGalton={(path) => {
            setReplay((previous) => ({ id: (previous?.id ?? 0) + 1, path }));
            open('galton');
          }}
        />
        <HiddenPicture active={view === 'picture'} />
        <SierpinskiTriangle active={view === 'triangle'} />
        <NoiseImage active={view === 'noise'} />
        <MeanShift active={view === 'mean'} />
        <Silhouette active={view === 'silhouette'} />
        {inSchool && !home && view !== 'study/research' ? <CourseApp route={view} /> : null}
        {view === 'study/research' ? <StudyLab active /> : null}
      </main>
    </div>
  );
}
