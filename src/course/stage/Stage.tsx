/**
 * Урок-сцены: крупная картинка, короткий текст и пошаговые «появления», как в презентации.
 * Сцены сгруппированы в главы (Лекция, Опыт, Проверь себя, Дальше). Листается кнопками, стрелками, пробелом;
 * есть полный экран, заметки для преподавателя и переход к любой главе или сцене.
 */
import {
  type ComponentType,
  createContext,
  type ReactNode,
  type Ref,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { reducedMotion } from '../Art';
import { FitBox } from './FitBox';

/**
 * Движение в сценах. По умолчанию — как в системе («уменьшить движение» выключает анимацию),
 * но преподаватель может включить его кнопкой «Анимация»: выбор запоминается в браузере.
 */
const MOTION_KEY = 'matstat-stage-motion';
const MotionContext = createContext(true);
export const useStageMotion = () => useContext(MotionContext);

function initialMotion(): boolean {
  try {
    const saved = window.localStorage.getItem(MOTION_KEY);
    if (saved === 'on' || saved === 'off') return saved === 'on';
  } catch {
    /* хранилище недоступно — берём системную настройку */
  }
  return !reducedMotion();
}

export interface SceneViewProps {
  /** Номер текущего появления, от 0 до steps − 1. */
  step: number;
}

export interface SceneDef {
  id: string;
  /** Короткое название для полосы сцен. */
  title: string;
  /** Глава урока; по умолчанию «Лекция». */
  chapter?: string;
  /** Тезисы сцены: по одному на каждое появление. */
  beats: ReactNode[];
  /** Что говорит преподаватель: вопросы залу, на что обратить внимание. */
  notes?: ReactNode;
  /** 'cover' — заставка поверх картинки; 'wide' — текст сверху, интерактив на всю ширину. */
  layout?: 'split' | 'cover' | 'wide';
  /** Без колонки текста: слайд сам всё показывает (вопросы тренировки). */
  bare?: boolean;
  View: ComponentType<SceneViewProps>;
}

/** Управление сценами снаружи: шапка урока переключает главы. */
export interface StageApi {
  goChapter: (chapter: string) => void;
  goScene: (id: string, step?: number) => void;
  openPanel: (id: string) => void;
}

/** То же изнутри сцены: например, итог тренировки отправляет к вопросу с ошибкой. */
const NavContext = createContext<StageApi>({ goChapter: () => undefined, goScene: () => undefined, openPanel: () => undefined });
export const useStageNav = () => useContext(NavContext);

export const LECTURE = 'Лекция';
const RESUME = 'matstat-stage-pos/';
const chapterOf = (scene: SceneDef) => scene.chapter ?? LECTURE;

interface Position {
  scene: number;
  step: number;
}

const INTERACTIVE = /^(INPUT|TEXTAREA|SELECT)$/;
const CLICKABLE = /^(BUTTON|A|SUMMARY|LABEL)$/;

export interface StageProps {
  scenes: SceneDef[];
  label: string;
  /** Кнопка на последнем шаге последней сцены. */
  finish?: { label: string; onClick: () => void };
  apiRef?: Ref<StageApi>;
  /** Сообщает, какая глава открыта. */
  onChapter?: (chapter: string) => void;
  /** Панели поверх сцен: содержание курса, конспект. Кнопки — слева в верхней полосе. */
  panels?: StagePanel[];
  /** Ключ для «продолжить с места»: последняя сцена запоминается в браузере. */
  resumeKey?: string;
}

export interface StagePanel {
  id: string;
  label: string;
  content: ReactNode;
}

/** Что урок передаёт лекции: сцены после лекции (опыт, вопросы, переход) и управление. */
export type LectureStageProps = Omit<StageProps, 'scenes' | 'label'> & { tail?: SceneDef[] };

export function Stage({ scenes, label, finish, apiRef, onChapter, panels = [], resumeKey }: StageProps) {
  const root = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState<string | null>(null);
  const openPanel = panels.find((p) => p.id === panel);
  const [pos, setPos] = useState<Position>(() => {
    if (!resumeKey) return { scene: 0, step: 0 };
    try {
      const saved = JSON.parse(window.localStorage.getItem(RESUME + resumeKey) ?? 'null') as { id?: string; step?: number } | null;
      const index = saved?.id ? scenes.findIndex((s) => s.id === saved.id) : -1;
      if (index > 0) return { scene: index, step: Math.min(Math.max(0, saved?.step ?? 0), scenes[index].beats.length - 1) };
    } catch {
      /* нет сохранения — с начала */
    }
    return { scene: 0, step: 0 };
  });
  const [resumed] = useState(() => pos.scene > 0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [notes, setNotes] = useState(false);
  const [full, setFull] = useState(false);
  const [motion, setMotion] = useState(initialMotion);
  const toggleMotion = () => {
    const next = !motion;
    setMotion(next);
    try {
      window.localStorage.setItem(MOTION_KEY, next ? 'on' : 'off');
    } catch {
      /* не сохранится — не страшно */
    }
  };

  const index = Math.min(pos.scene, scenes.length - 1);
  const scene = scenes[index];
  const steps = scene.beats.length;
  const last = index === scenes.length - 1 && pos.step === steps - 1;
  const first = index === 0 && pos.step === 0;
  const chapters = [...new Set(scenes.map(chapterOf))];
  const chapter = chapterOf(scene);
  const inChapter = scenes.map((s, i) => ({ s, i })).filter(({ s }) => chapterOf(s) === chapter);
  const numberInChapter = inChapter.findIndex(({ i }) => i === index);

  useEffect(() => onChapter?.(chapter), [chapter, onChapter]);
  useEffect(() => {
    if (!resumeKey) return;
    try {
      window.localStorage.setItem(RESUME + resumeKey, JSON.stringify({ id: scenes[pos.scene]?.id, step: pos.step }));
    } catch {
      /* не сохранится — не страшно */
    }
  }, [resumeKey, pos, scenes]);

  const go = useCallback(
    (delta: 1 | -1) => {
      setDirection(delta > 0 ? 'next' : 'prev');
      setPos((p) => {
        const count = scenes[p.scene].beats.length;
        if (delta > 0) {
          if (p.step < count - 1) return { ...p, step: p.step + 1 };
          if (p.scene < scenes.length - 1) return { scene: p.scene + 1, step: 0 };
          return p;
        }
        if (p.step > 0) return { ...p, step: p.step - 1 };
        if (p.scene > 0) return { scene: p.scene - 1, step: scenes[p.scene - 1].beats.length - 1 };
        return p;
      });
    },
    [scenes],
  );

  const jump = useCallback(
    (target: number, step = 0) => {
      setDirection(target >= index ? 'next' : 'prev');
      setPos({ scene: target, step: Math.min(step, scenes[target].beats.length - 1) });
      root.current?.focus({ preventScroll: true });
    },
    [index, scenes],
  );

  const api: StageApi = {
    goChapter: (name) => {
      const target = scenes.findIndex((s) => chapterOf(s) === name);
      if (target >= 0) jump(target);
    },
    goScene: (id, step = 0) => {
      const target = scenes.findIndex((s) => s.id === id);
      if (target >= 0) jump(target, step);
    },
    openPanel: (id) => setPanel(id),
  };
  useImperativeHandle(apiRef, () => api);

  // Полный экран: настоящий через Fullscreen API, а если браузер отказал (iPhone, встроенное окно) — на всё окно через CSS.
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === root.current);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  useEffect(() => {
    if (!fallback) return;
    const esc = (event: globalThis.KeyboardEvent) => event.key === 'Escape' && setFallback(false);
    document.addEventListener('keydown', esc);
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', esc);
      document.documentElement.style.overflow = '';
    };
  }, [fallback]);

  const toggleFull = () => {
    if (fallback) setFallback(false);
    else if (document.fullscreenElement) void document.exitFullscreen();
    else if (root.current?.requestFullscreen) root.current.requestFullscreen().catch(() => setFallback(true));
    else setFallback(true);
    root.current?.focus({ preventScroll: true });
  };
  const expanded = full || fallback;

  const onKey = (event: globalThis.KeyboardEvent) => {
    // Открыта панель: стрелки листают её, а не сцены; Esc закрывает панель, но не полный экран.
    if (openPanel) {
      if (event.key === 'Escape') {
        event.stopImmediatePropagation();
        setPanel(null);
        root.current?.focus({ preventScroll: true });
      }
      return;
    }
    const target = event.target as HTMLElement;
    if (INTERACTIVE.test(target.tagName) || event.altKey || event.ctrlKey || event.metaKey) return;
    const onButton = CLICKABLE.test(target.tagName);
    const key = event.key;
    if (key === 'ArrowRight' || key === 'PageDown' || ((key === ' ' || key === 'Enter') && !onButton)) {
      event.preventDefault();
      go(1);
    } else if (key === 'ArrowLeft' || key === 'PageUp') {
      event.preventDefault();
      go(-1);
    } else if (key === 'Home') {
      event.preventDefault();
      jump(0);
    } else if (key === 'End') {
      event.preventDefault();
      jump(scenes.length - 1);
    } else if (key === 'f' || key === 'F' || key === 'а' || key === 'А') {
      toggleFull();
    } else if (key === 'n' || key === 'N' || key === 'т' || key === 'Т') {
      setNotes((v) => !v);
    }
  };

  // Клавиши слушаем на всём документе: после ответа кнопка варианта блокируется и теряет фокус,
  // фокус уходит на <body> — и стрелки, повешенные только на сцену, переставали работать.
  const keyRef = useRef(onKey);
  keyRef.current = onKey;
  useEffect(() => {
    const listener = (event: globalThis.KeyboardEvent) => keyRef.current(event);
    document.addEventListener('keydown', listener, true);
    return () => document.removeEventListener('keydown', listener, true);
  }, []);

  // Общий прогресс: сцены целиком плюс доля пройденных появлений текущей.
  const progress = (index + (steps > 1 ? pos.step / (steps - 1) : 1)) / scenes.length;
  const View = scene.View;
  const nextScene = scenes[index + 1];
  const nextLabel =
    pos.step < steps - 1
      ? 'Дальше'
      : !nextScene
        ? 'Конец'
        : chapterOf(nextScene) !== chapter
          ? `${chapterOf(nextScene)} →`
          : `${nextScene.title} →`;

  return (
    <div
      ref={root}
      className={'c-stage' + (expanded ? ' c-stage--full' : '') + (motion ? '' : ' c-stage--still')}
      tabIndex={0}
      role="region"
      aria-roledescription="слайды"
      aria-label={label}
    >
      <div className="c-stage-bar">
        {panels.map((p) => (
          <button key={p.id} type="button" className="c-stage-tool c-stage-panel-btn" aria-expanded={panel === p.id} onClick={() => setPanel(panel === p.id ? null : p.id)}>
            {p.label}
          </button>
        ))}
        {chapters.length > 1 ? (
          <ol className="c-stage-chapters" aria-label="Главы урока">
            {chapters.map((name, k) => (
              <li key={name}>
                <button type="button" className="c-stage-chapter" aria-current={name === chapter ? 'step' : undefined} onClick={() => api.goChapter(name)}>
                  <span className="c-stage-chapter-num">{k + 1}</span>
                  {name}
                </button>
              </li>
            ))}
          </ol>
        ) : null}
        <div className="c-stage-tools">
          <button type="button" className="c-stage-tool" aria-pressed={motion} onClick={toggleMotion} title="Анимация и переходы">
            Анимация
          </button>
          <button type="button" className="c-stage-tool" aria-pressed={notes} onClick={() => setNotes((v) => !v)} title="Заметки преподавателя (N)">
            Заметки
          </button>
          <button type="button" className="c-stage-tool" onClick={toggleFull} title="Полный экран (F)">
            {expanded ? 'Выйти' : 'На весь экран'}
          </button>
        </div>
      </div>
      <div className="c-stage-subbar">
        <ol className="c-stage-rail" aria-label={`Сцены главы «${chapter}»`}>
          {inChapter.map(({ s, i }, k) => (
            <li key={s.id}>
              <button
                type="button"
                className={'c-stage-dot' + (i < index ? ' is-done' : '') + (i === index ? ' is-current' : '')}
                aria-current={i === index ? 'step' : undefined}
                onClick={() => jump(i)}
                title={s.title}
              >
                <span className="visually-hidden">
                  Сцена {k + 1}: {s.title}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className="c-stage-count" aria-live="polite">
          <span className="c-stage-count-num">
            {numberInChapter + 1}/{inChapter.length}
          </span>
          <span className="visually-hidden"> {scene.title}</span>
        </p>
        {resumed && index > 0 ? (
          <button type="button" className="c-stage-restart" onClick={() => jump(0)}>
            ↺ С начала урока
          </button>
        ) : null}
      </div>
      <div className="c-stage-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>

      <NavContext.Provider value={api}>
        <div key={scene.id} className={`c-stage-scene c-stage-scene--${scene.layout ?? 'split'} c-stage-scene--in-${direction}` + (scene.bare ? ' c-stage-scene--bare' : '')}>
          <div className="c-stage-copy" hidden={scene.bare}>
            <FitBox align="start">
              <p className="c-stage-kicker">
                {chapter} · {scene.title}
              </p>
              <ol className="c-stage-beats">
                {scene.beats.map((beat, i) =>
                  i <= pos.step ? (
                    <li key={i} className={i === pos.step ? 'is-current' : 'is-past'}>
                      {beat}
                    </li>
                  ) : null,
                )}
              </ol>
            </FitBox>
          </div>
          <div className="c-stage-visual">
            <FitBox align={scene.layout === 'wide' ? 'start' : 'center'}>
              <MotionContext.Provider value={motion}>
                <View step={pos.step} />
              </MotionContext.Provider>
            </FitBox>
          </div>
        </div>
      </NavContext.Provider>

      {notes ? (
        <aside className="c-stage-notes" aria-label="Заметки преподавателя">
          <p className="c-stage-notes-label">Преподавателю</p>
          {scene.notes ? <div>{scene.notes}</div> : null}
          <p className="c-stage-notes-keys">← → или пробел — листать · F — весь экран · N — заметки · Esc — закрыть панель</p>
        </aside>
      ) : null}

      <div className="c-stage-nav">
        <button type="button" className="c-btn c-btn--ghost c-btn--small" onClick={() => go(-1)} disabled={first} aria-label="Назад">
          ←
        </button>
        <div className="c-stage-pips" aria-hidden="true">
          {scene.beats.map((_, i) => (
            <span key={i} className={i <= pos.step ? 'is-on' : ''} />
          ))}
        </div>
        {last && finish ? (
          <button type="button" className="c-btn c-btn--small c-stage-next" onClick={finish.onClick}>
            {finish.label}
          </button>
        ) : (
          <button type="button" className="c-btn c-btn--small c-stage-next" onClick={() => go(1)} disabled={last}>
            {nextLabel}
          </button>
        )}
      </div>

      {openPanel ? (
        <div className="c-stage-overlay" onClick={() => setPanel(null)}>
          <aside className="c-stage-drawer" role="dialog" aria-modal="true" aria-label={openPanel.label} onClick={(e) => e.stopPropagation()}>
            <div className="c-stage-drawer-head">
              <p className="c-stage-drawer-title">{openPanel.label}</p>
              <button type="button" className="c-stage-tool" onClick={() => setPanel(null)} autoFocus>
                Закрыть
              </button>
            </div>
            <div className="c-stage-drawer-body">{openPanel.content}</div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
