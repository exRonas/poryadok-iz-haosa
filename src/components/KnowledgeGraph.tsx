/**
 * Карта знаний — главная сайта. Уроки 1.1…4.4 — «нейроны», связанные по порядку курса и смысловыми перемычками
 * между курсами; все пути сходятся к финальному тесту. Эксперименты — шестиугольные «лаборатории» рядом со своими уроками.
 * Состояние берётся из прогресса: пройдено, следующий шаг, впереди. Очки и уровень — за уроки, тренировки и итоги.
 */
import { type CSSProperties, type KeyboardEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { COURSES } from '../course/courses';
import { browserStorage, PREFIX, readRecord } from '../course/progress';
import { FINAL_HASH, lessonHash, summaryHash } from '../course/routing';
import { prefersReducedMotion } from '../course/sprites';
import { EXPERIMENTS } from '../experimentsList';

type Kind = 'lesson' | 'hub' | 'final' | 'exp';
type State = 'done' | 'next' | 'open' | 'locked';

interface GNode {
  id: string;
  kind: Kind;
  x: number;
  y: number;
  r: number;
  label: string;
  title: string;
  kicker: string;
  href?: string;
  experiment?: string;
  state: State;
  phase: number;
}
interface GEdge {
  a: string;
  b: string;
  kind: 'seq' | 'hub' | 'cross' | 'exp' | 'final';
}

/** Смысловые связи между курсами: одно понятие развивается дальше. */
const CROSS: [string, string][] = [
  ['descriptive/sample', 'distributions/paths'],
  ['descriptive/center', 'distributions/moments'],
  ['descriptive/spread', 'limits/averaging'],
  ['descriptive/spread', 'distributions/normal'],
  ['distributions/normal', 'limits/clt'],
  ['distributions/moments', 'montecarlo/indicator'],
  ['limits/frequency', 'montecarlo/share'],
  ['limits/frequency', 'montecarlo/precision'],
];

const LEVELS = ['Наблюдатель', 'Исследователь', 'Аналитик', 'Статистик', 'Мастер вероятностей', 'Повелитель хаоса'];
const XP_PER_LEVEL = 600;

function practiceScore(key: string): number {
  try {
    const raw = JSON.parse(window.localStorage.getItem(PREFIX + key) ?? 'null') as { first?: unknown[] } | null;
    return Array.isArray(raw?.first) ? raw.first.filter((v) => v === true).length : 0;
  } catch {
    return 0;
  }
}

/** Граф в «альбомных» координатах 1860 × 980 (слева место под панель уровня); для портретного экрана координаты транспонируются. */
function buildGraph() {
  const storage = browserStorage();
  const nodes: GNode[] = [];
  const edges: GEdge[] = [];
  let xp = 0;
  let doneLessons = 0;
  const order = COURSES.flatMap((course) => course.lessons.map((lesson) => ({ course, lesson })));
  const nextIndex = order.findIndex(({ course, lesson }) => !readRecord(storage, `${course.id}/${lesson.id}`).done);

  COURSES.forEach((course, k) => {
    const cx = 360 + k * 370;
    const cy = 470 + (k % 2 ? -60 : 60);
    const courseDone = course.lessons.every((lesson) => readRecord(storage, `${course.id}/${lesson.id}`).done);
    const summaryDone = readRecord(storage, `${course.id}/summary`).done;
    if (summaryDone) xp += 150;
    // Узел курса добавляется после его уроков: порядок Tab идёт по пути 1.1 → 1.4 → итог курса 1 → 2.1…
    const hub: GNode = {
      id: `hub/${course.id}`,
      kind: 'hub',
      x: cx,
      y: cy,
      r: 44,
      label: String(course.number),
      title: course.title,
      kicker: `Курс ${course.number} · итог курса`,
      href: summaryHash(course),
      state: summaryDone ? 'done' : courseDone ? 'next' : 'open',
      phase: k * 1.7,
    };
    // Путь внутри курса идёт слева направо: первый урок слева, последний — справа, ближе к следующему курсу.
    const angles = (k % 2 ? [-160, 120, 40, -30] : [160, -120, -40, 30]).map((a) => a * (Math.PI / 180));
    course.lessons.forEach((lesson, i) => {
      const id = `${course.id}/${lesson.id}`;
      const done = readRecord(storage, id).done;
      if (done) {
        doneLessons += 1;
        xp += 100;
      }
      xp += practiceScore(`${id}/practice`) * 10;
      const index = order.findIndex((o) => o.lesson === lesson);
      nodes.push({
        id,
        kind: 'lesson',
        x: cx + Math.cos(angles[i]) * 160,
        y: cy + Math.sin(angles[i]) * 160,
        r: 28,
        label: lesson.number,
        title: lesson.title,
        kicker: `Урок ${lesson.number} · курс ${course.number}`,
        href: lessonHash(course, lesson),
        experiment: lesson.experiment.hash.slice(1),
        state: done ? 'done' : index === nextIndex ? 'next' : index > nextIndex && nextIndex >= 0 ? 'locked' : 'open',
        phase: k * 1.7 + i * 0.9,
      });
      edges.push({ a: `hub/${course.id}`, b: id, kind: 'hub' });
      if (i > 0) edges.push({ a: `${course.id}/${course.lessons[i - 1].id}`, b: id, kind: 'seq' });
    });
    nodes.push(hub);
    if (k > 0) {
      const prev = COURSES[k - 1];
      edges.push({ a: `${prev.id}/${prev.lessons[prev.lessons.length - 1].id}`, b: `${course.id}/${course.lessons[0].id}`, kind: 'seq' });
    }
    edges.push({ a: `hub/${course.id}`, b: 'final', kind: 'final' });
  });

  const finalDone = readRecord(storage, 'final/summary').done;
  if (finalDone) xp += 500;
  nodes.push({
    id: 'final',
    kind: 'final',
    x: 1740,
    y: 470,
    r: 58,
    label: '★',
    title: 'Финальный тест',
    kicker: doneLessons === order.length ? 'Все уроки пройдены — путь открыт' : `Рекомендуем после всех уроков · ${doneLessons}/${order.length}`,
    href: FINAL_HASH,
    state: finalDone ? 'done' : doneLessons === order.length ? 'next' : 'locked',
    phase: 9,
  });
  const last = COURSES[COURSES.length - 1];
  edges.push({ a: `${last.id}/${last.lessons[last.lessons.length - 1].id}`, b: 'final', kind: 'seq' });
  CROSS.forEach(([a, b]) => edges.push({ a, b, kind: 'cross' }));

  // Эксперименты: над или под средним положением своих уроков, без наложений.
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const exps = EXPERIMENTS.map((exp) => {
    const linked = nodes.filter((n) => n.kind === 'lesson' && n.experiment === exp.id);
    const mx = linked.length ? linked.reduce((s, n) => s + n.x, 0) / linked.length : 800;
    return { exp, linked, mx };
  }).sort((p, q) => p.mx - q.mx);
  const lanes = [
    { y: 96, last: 240 },
    { y: 830, last: 240 },
  ];
  exps.forEach(({ exp, linked, mx }, i) => {
    const lane = lanes[i % 2];
    const x = Math.max(mx, lane.last + 230);
    lane.last = x;
    nodes.push({
      id: `exp/${exp.id}`,
      kind: 'exp',
      x: Math.min(1780, x),
      y: lane.y,
      r: 34,
      label: exp.formula,
      title: exp.title,
      kicker: 'Большой эксперимент',
      experiment: exp.id,
      state: 'open',
      phase: i * 2.3 + 0.5,
    });
    linked.forEach((n) => edges.push({ a: `exp/${exp.id}`, b: n.id, kind: 'exp' }));
  });
  void byId;
  return { nodes, edges, xp, doneLessons, total: order.length, next: nextIndex >= 0 ? order[nextIndex] : null };
}

function motionAllowed() {
  return !prefersReducedMotion();
}

const hexagon = (r: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');

/** Подпись узла в две строки по ~16 символов. */
function wrap(text: string, max = 16): string[] {
  const words = text.split(' ');
  const lines: string[] = [''];
  words.forEach((w) => {
    const cur = lines[lines.length - 1];
    if ((cur + ' ' + w).trim().length > max && cur) lines.push(w);
    else lines[lines.length - 1] = (cur + ' ' + w).trim();
  });
  return lines.slice(0, 3);
}

export function KnowledgeGraph({ onOpenExperiment }: { onOpenExperiment: (id: string) => void }) {
  const graph = useMemo(buildGraph, []);
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1600, h: 900, top: 72 });
  const [t, setT] = useState(0);
  const [hover, setHover] = useState<string | null>(null);
  const [warp, setWarp] = useState<{ x: number; y: number; tone: 'lesson' | 'exp' } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const top = Math.round(document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 72);
      setSize({ w: window.innerWidth, h: window.innerHeight - top, top });
    };
    measure();
    window.scrollTo({ top: 0 });
    document.documentElement.classList.add('c-player-open');
    window.addEventListener('resize', measure);
    return () => {
      document.documentElement.classList.remove('c-player-open');
      window.removeEventListener('resize', measure);
    };
  }, []);

  // Узлы мягко покачиваются, рёбра следуют за ними (~30 кадров в секунду).
  useEffect(() => {
    if (!motionAllowed()) return;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 33) return;
      last = now;
      setT(now / 1000);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const portrait = size.w < size.h * 0.95;
  const VW = portrait ? 980 : 1860;
  // В портретной раскладке сверху — место под панель уровня.
  const VH = portrait ? 2300 : 980;
  const pos = (n: GNode) => {
    const dx = Math.sin(t * 0.7 + n.phase) * 5;
    const dy = Math.cos(t * 0.55 + n.phase * 1.3) * 5;
    return portrait ? { x: n.y + dy, y: n.x + 440 + dx } : { x: n.x + dx, y: n.y + dy };
  };
  // SVG вписан с полями (preserveAspectRatio="meet"): пересчёт координат графа в пиксели экрана.
  const scale = Math.min(size.w / VW, size.h / VH);
  const screen = (p: { x: number; y: number }) => ({ x: (size.w - VW * scale) / 2 + p.x * scale, y: (size.h - VH * scale) / 2 + p.y * scale });
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const neighbours = useMemo(() => {
    if (!hover) return null;
    const set = new Set([hover]);
    graph.edges.forEach((e) => {
      if (e.a === hover) set.add(e.b);
      if (e.b === hover) set.add(e.a);
    });
    return set;
  }, [hover, graph.edges]);

  const open = (n: GNode) => {
    const p = pos(n);
    const go = () => {
      if (n.kind === 'exp' && n.experiment) onOpenExperiment(n.experiment);
      else if (n.href) window.location.hash = n.href;
    };
    if (!motionAllowed()) return go();
    setWarp({ ...screen(p), tone: n.kind === 'exp' ? 'exp' : 'lesson' });
    window.setTimeout(go, 520);
  };
  const onKey = (n: GNode) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open(n);
    }
  };

  const level = Math.min(LEVELS.length - 1, Math.floor(graph.xp / XP_PER_LEVEL));
  const levelXp = graph.xp - level * XP_PER_LEVEL;
  const hovered = hover ? byId.get(hover) : null;
  const hp = hovered ? screen(pos(hovered)) : null;
  const STATE_TEXT: Record<State, string> = { done: 'Пройдено', next: 'Следующий шаг', open: 'Открыто', locked: 'Впереди' };

  return (
    <section className="kg" style={{ top: size.top }} ref={host} aria-label="Карта знаний: уроки, эксперименты и финальный тест">
      <div className="kg-hud">
        <p className="kg-kicker">Карта знаний</p>
        <p className="kg-level">
          Уровень {level + 1} · <b>{LEVELS[level]}</b>
        </p>
        <div className="kg-xp" aria-label={`Опыт ${graph.xp}`}>
          <span style={{ width: `${(levelXp / XP_PER_LEVEL) * 100}%` }} />
        </div>
        <p className="kg-stats">
          {graph.xp} XP · уроков {graph.doneLessons}/{graph.total}
        </p>
        {graph.next ? (
          <a className="c-btn c-btn--small kg-continue" href={lessonHash(graph.next.course, graph.next.lesson)}>
            {graph.doneLessons ? 'Продолжить' : 'Начать'}: урок {graph.next.lesson.number} →
          </a>
        ) : (
          <a className="c-btn c-btn--small kg-continue" href={FINAL_HASH}>
            К финальному тесту →
          </a>
        )}
      </div>

      <svg className="kg-svg" viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid meet" role="group" aria-label="Граф тем">
        <defs>
          <radialGradient id="kg-done" cx="35%" cy="30%">
            <stop offset="0%" stopColor="#9aa4ff" />
            <stop offset="65%" stopColor="#4a5cff" />
            <stop offset="100%" stopColor="#2a35c8" />
          </radialGradient>
          <radialGradient id="kg-hub" cx="35%" cy="30%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="40%" stopColor="#6878ff" />
            <stop offset="100%" stopColor="#ff4fc8" />
          </radialGradient>
          <radialGradient id="kg-final" cx="40%" cy="35%">
            <stop offset="0%" stopColor="#ffd6f2" />
            <stop offset="55%" stopColor="#ff4fc8" />
            <stop offset="100%" stopColor="#7a1a5e" />
          </radialGradient>
          <filter id="kg-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g className="kg-edges">
          {graph.edges.map((e, i) => {
            const a = byId.get(e.a);
            const b = byId.get(e.b);
            if (!a || !b) return null;
            const pa = pos(a);
            const pb = pos(b);
            const lit = neighbours ? neighbours.has(e.a) && neighbours.has(e.b) : false;
            const dim = neighbours && !lit;
            const done = a.state === 'done' && (b.state === 'done' || b.state === 'next');
            // Лёгкий изгиб ребра — как в графах заметок.
            const mx = (pa.x + pb.x) / 2 + (pb.y - pa.y) * 0.12;
            const my = (pa.y + pb.y) / 2 - (pb.x - pa.x) * 0.12;
            return (
              <path
                key={i}
                d={`M${pa.x.toFixed(1)},${pa.y.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${pb.x.toFixed(1)},${pb.y.toFixed(1)}`}
                className={`kg-edge kg-edge--${e.kind}` + (done ? ' is-done' : '') + (lit ? ' is-lit' : '') + (dim ? ' is-dim' : '')}
              />
            );
          })}
        </g>

        {graph.nodes.map((n) => {
          const p = pos(n);
          const dim = neighbours && !neighbours.has(n.id);
          const lines = wrap(n.title, n.kind === 'exp' ? 18 : 16);
          return (
            <g
              key={n.id}
              className={`kg-node kg-node--${n.kind} is-${n.state}` + (dim ? ' is-dim' : '') + (hover === n.id ? ' is-hover' : '')}
              transform={`translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`}
              tabIndex={0}
              role="link"
              aria-label={`${n.kicker}: ${n.title}. ${STATE_TEXT[n.state]}`}
              onMouseEnter={() => setHover(n.id)}
              onMouseLeave={() => setHover((h) => (h === n.id ? null : h))}
              onFocus={() => setHover(n.id)}
              onBlur={() => setHover((h) => (h === n.id ? null : h))}
              onClick={() => open(n)}
              onKeyDown={onKey(n)}
              style={{ '--phase': `${n.phase}s` } as CSSProperties}
            >
              {n.state === 'next' ? <circle className="kg-pulse" r={n.r + 8} /> : null}
              {n.kind === 'exp' ? (
                <polygon className="kg-shape" points={hexagon(n.r)} />
              ) : (
                <circle className="kg-shape" r={n.r} filter={n.kind !== 'lesson' || n.state === 'done' ? 'url(#kg-glow)' : undefined} />
              )}
              <text className="kg-label" y={n.kind === 'exp' ? 4 : n.kind === 'final' ? 12 : 6}>
                {n.kind === 'exp' ? '⚗' : n.label}
              </text>
              {n.state === 'done' && n.kind === 'lesson' ? (
                <g className="kg-check" transform={`translate(${n.r * 0.72},${-n.r * 0.72})`}>
                  <circle r={10} />
                  <path d="M-4 0 L-1 3 L4 -3" />
                </g>
              ) : null}
              {n.state === 'locked' && n.kind === 'final' ? (
                <text className="kg-lock" y={-n.r - 12}>
                  🔒
                </text>
              ) : null}
              <text className="kg-title" y={n.r + 22}>
                {lines.map((line, i) => (
                  <tspan key={i} x={0} dy={i ? 17 : 0}>
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}
      </svg>

      {hovered && hp ? (
        <div
          className={`kg-tip kg-tip--${hovered.kind}`}
          style={{ left: hp.x, top: hp.y } as CSSProperties}
          role="status"
        >
          <span className="kg-tip-kicker">{hovered.kicker}</span>
          <b>{hovered.title}</b>
          {hovered.kind === 'exp' ? <span>{EXPERIMENTS.find((e) => e.id === hovered.experiment)?.hint}</span> : <span className={`kg-tip-state is-${hovered.state}`}>{STATE_TEXT[hovered.state]}</span>}
        </div>
      ) : null}

      <div className="kg-legend" aria-hidden="true">
        <span className="kg-legend-item kg-legend-item--done">пройдено</span>
        <span className="kg-legend-item kg-legend-item--next">следующий шаг</span>
        <span className="kg-legend-item kg-legend-item--locked">впереди</span>
        <span className="kg-legend-item kg-legend-item--exp">эксперимент</span>
        <span className="kg-legend-item kg-legend-item--cross">связь между курсами</span>
      </div>
      <a className="kg-research" href="#study/research">
        Исследование с преподавателем →
      </a>

      {warp ? <div className={`kg-warp kg-warp--${warp.tone}`} style={{ left: warp.x, top: warp.y } as CSSProperties} aria-hidden="true" /> : null}
    </section>
  );
}
