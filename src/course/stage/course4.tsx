/** Лекции курса 4 «Оценивание и Монте-Карло» в виде сцен. */
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { formatShare, formatStatistic as f } from '../../lib/format';
import cover41v from '../art/cover-41.webm';
import cover41 from '../art/cover-41.webp';
import cover42v from '../art/cover-42.webm';
import cover42 from '../art/cover-42.webp';
import cover43v from '../art/cover-43.webm';
import cover43 from '../art/cover-43.webp';
import cover44v from '../art/cover-44.webm';
import cover44 from '../art/cover-44.webp';
import artArea from '../art/lesson-area.webp';
import artIndicator from '../art/lesson-indicator.webp';
import artPrecision from '../art/lesson-precision.webp';
import artShare from '../art/lesson-share.webp';
import { Bits, DistSvg, Plot } from './charts';
import { Card, Cover, CoverTitle, HistBars, Num, seeded, StageSlider, stageOf, SummaryArt } from './kit';
import { type SceneDef, type SceneViewProps, useStageMotion } from './Stage';

const r2 = (v: number) => Math.round(v * 100) / 100;
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/* =====================================================================
   4.1 Оценка доли
   ===================================================================== */

/** Поле 20 × 20: клетки рисунка (кольцо) — «признак». Истинная доля считается по полю. */
const SIDE = 20;
const FIELD = Array.from({ length: SIDE * SIDE }, (_, i): number => {
  const x = (i % SIDE) - 9.5;
  const y = Math.floor(i / SIDE) - 9.5;
  const r = Math.hypot(x, y);
  return r < 8.6 && r > 3.2 ? 1 : 0;
});
const TRUE_P = FIELD.reduce((a, b) => a + b, 0) / FIELD.length;

function sampleCells(n: number, seed: number, topOnly = false) {
  const rand = seeded(seed);
  const pool = topOnly ? FIELD.map((_, i) => i).filter((i) => i < SIDE * 4) : FIELD.map((_, i) => i);
  const picked = new Set<number>();
  while (picked.size < Math.min(n, pool.length)) picked.add(pool[Math.floor(rand() * pool.length)]);
  return picked;
}

function Field({ open, reveal = false }: { open: Set<number>; reveal?: boolean }) {
  return (
    <div className="c-field" role="img" aria-label={`Открыто ${open.size} клеток из ${FIELD.length}`}>
      {FIELD.map((v, i) => (
        <span key={i} className={'c-field-cell' + (open.has(i) || reveal ? (v ? ' is-yes' : ' is-no') : '')} style={{ '--i': i % 37 } as CSSProperties} />
      ))}
    </div>
  );
}

function PopulationView({ step }: SceneViewProps) {
  const [n, setN] = useState(50);
  const [seed, setSeed] = useState(1);
  const open = useMemo(() => sampleCells(n, 410 + seed), [n, seed]);
  const k = [...open].filter((i) => FIELD[i]).length;
  return (
    <div className="c-split2">
      <Field open={open} reveal={step >= 2} />
      <div className="c-x-stack">
        <StageSlider label="Выборка n" value={n} min={10} max={200} step={10} onChange={setN} />
        <button type="button" className="c-btn c-btn--small c-btn--ghost" onClick={() => setSeed((s) => s + 1)}>
          Другая случайная выборка
        </button>
        {step >= 1 ? (
          <p className="c-s-readout">
            k = <b>{k}</b> из n = {n} → p̂ = k / n = <b>{f(r2(k / n))}</b>
          </p>
        ) : null}
        {step >= 2 ? (
          <p className="c-s-readout is-ok">
            Истинная доля p = <b>{f(r3(TRUE_P))}</b>
          </p>
        ) : null}
      </div>
    </div>
  );
}

function TwentyView({ step }: SceneViewProps) {
  const [round, setRound] = useState(0);
  const n = 50;
  const intervals = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => {
        const open = sampleCells(n, 4100 + round * 20 + i);
        const ph = [...open].filter((c) => FIELD[c]).length / n;
        const se = Math.sqrt((ph * (1 - ph)) / n);
        return { ph, lo: ph - 2 * se, hi: ph + 2 * se };
      }),
    [round],
  );
  const misses = intervals.filter((iv) => iv.lo > TRUE_P || iv.hi < TRUE_P).length;
  const shown = step === 0 ? 1 : 20;
  const X = (v: number) => 40 + v * 560;
  return (
    <div className="c-x-stack">
      <svg viewBox="0 0 640 330" className="c-ch" role="img" aria-label={`20 интервалов, промахов ${misses}`}>
        <line x1={X(TRUE_P)} x2={X(TRUE_P)} y1={0} y2={310} stroke="#5fd38d" strokeWidth={2} strokeDasharray="6 5" />
        <text x={X(TRUE_P) + 6} y={14} className="c-ch-hlabel" fill="#5fd38d" style={{ textAnchor: 'start' }}>
          истинная p
        </text>
        {intervals.slice(0, shown).map((iv, i) => {
          const miss = iv.lo > TRUE_P || iv.hi < TRUE_P;
          const y = 26 + i * 14.5;
          return (
            <g key={`${round}-${i}`} className="c-iv" style={{ '--i': i } as CSSProperties}>
              <line x1={X(Math.max(0, iv.lo))} x2={X(Math.min(1, iv.hi))} y1={y} y2={y} stroke={miss ? '#ff4fc8' : '#8290ff'} strokeWidth={5} strokeLinecap="round" />
              <circle cx={X(iv.ph)} cy={y} r={4} fill="#fff" />
            </g>
          );
        })}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <text key={t} x={X(t)} y={326} className="c-ch-tick">
            {f(t)}
          </text>
        ))}
      </svg>
      {step >= 1 ? (
        <div className="c-x-row">
          <p className="c-s-readout">
            Промахнулись <b>{misses}</b> из 20 — в среднем около одного.
          </p>
          <button type="button" className="c-btn c-btn--small c-btn--ghost" onClick={() => setRound((r) => r + 1)}>
            Ещё 20 опросов
          </button>
        </div>
      ) : null}
    </div>
  );
}

function WidthView() {
  const [n, setN] = useState(100);
  const se = Math.sqrt(0.25 / n);
  return (
    <div className="c-x-stack">
      <Plot
        label="Половина ширины интервала 2σ̂ при p̂ = 0,5"
        xMin={10}
        xMax={2000}
        logX
        yMin={0}
        yMax={0.35}
        xTicks={[10, 100, 1000]}
        yTicks={[0, 0.1, 0.2, 0.3]}
        lines={[{ points: Array.from({ length: 80 }, (_, i) => { const x = 10 * 200 ** (i / 79); return [x, 2 * Math.sqrt(0.25 / x)] as const; }), tone: 'accent', width: 3 }]}
        dots={[{ x: n, y: 2 * se, tone: 'theory', label: `±${formatShare(2 * se)}` }]}
        height={260}
        xLabel="n"
      />
      <StageSlider label="Выборка n" value={n} min={10} max={2000} step={10} onChange={setN} />
    </div>
  );
}

function BiasView41() {
  const [n, setN] = useState(60);
  const open = useMemo(() => sampleCells(n, 4199, true), [n]);
  const k = [...open].filter((i) => FIELD[i]).length;
  return (
    <div className="c-split2">
      <Field open={open} />
      <div className="c-x-stack">
        <StageSlider label="Выборка n (только верхние 4 ряда)" value={n} min={10} max={80} step={10} onChange={setN} />
        <p className="c-s-readout">
          p̂ = <b>{f(r2(k / Math.max(1, open.size)))}</b> при истинной <b>{f(r3(TRUE_P))}</b> — сколько ни увеличивай n.
        </p>
      </div>
    </div>
  );
}

const SCENES_41: SceneDef[] = [
  {
    id: 'cover',
    title: 'Оценка доли',
    layout: 'cover',
    beats: [
      <CoverTitle compact main="Оценка" accent="доли" lead="Проверить всех нельзя. По случайной выборке судим о целом — и знаем, насколько ошибаемся." />,
      <>Вопрос залу: опросили 100 человек, 52 «за». Можно сказать, что большинство за?</>,
    ],
    notes: <p>Нет: интервал 0,52 ± 0,10 — от 42 % до 62 %, большинство не доказано.</p>,
    View: ({ step }) => <Cover step={step} still={cover41} video={cover41v} poll={{ question: '52 из 100 «за». Большинство?', options: ['да', 'нельзя сказать', 'нет'] }} />,
  },
  {
    id: 'population',
    title: 'Выборка',
    beats: [
      <>
        <b>Генеральная совокупность</b> — все 400 клеток поля. Мы видим только случайную выборку.
      </>,
      <>
        <b>Выборочная доля</b> <Num>p̂ = k / n</Num> — точечная оценка неизвестной p.
      </>,
      <>Откроем всё поле: p̂ близка к правде, но не совпадает. Насколько можно ей верить?</>,
    ],
    View: PopulationView,
  },
  {
    id: 'twenty',
    title: '19 из 20',
    beats: [
      <>
        <b>Стандартная ошибка</b> <Num>σ̂ = √(p̂(1 − p̂)/n)</Num>. Интервал <Num>p̂ ± 2σ̂</Num> — 95-процентный.
      </>,
      <>Двадцать независимых опросов — двадцать интервалов. Случаен интервал, а не p: примерно 19 из 20 накрывают правду.</>,
    ],
    View: TwentyView,
  },
  {
    id: 'width',
    title: 'Ширина',
    beats: [<>Ширина ∝ 1/√n: вдвое уже — вчетверо больше опрошенных. И не зависит от размера совокупности.</>],
    View: WidthView,
  },
  {
    id: 'bias',
    title: 'Смещение',
    beats: [<>Формулы работают только для случайной выборки. Смотрим лишь верхние ряды — оценка смещена, и объём не спасает.</>],
    View: BiasView41,
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Оценка">
        <Num>p̂ = k / n</Num> — несмещённая и состоятельная
      </Card>,
      <Card title="Интервал">
        <Num>p̂ ± 2√(p̂(1 − p̂)/n)</Num> накрывает p в ~95 % выборок
      </Card>,
      <Card title="Условие">Выборка случайная; точность зависит от n, а не от размера страны</Card>,
    ],
    View: () => <SummaryArt src={artShare} alt="Сетка плиток: часть открыта" />,
  },
];

export const Lecture41Stage = stageOf(SCENES_41, 'Урок «Оценка доли» в сценах');

/* =====================================================================
   4.2 Площадь точками
   ===================================================================== */

/** Клякса: точка внутри, если r < 1 + 0,25 sin 3θ + 0,15 cos 5θ (в единицах полуквадрата). */
const inBlob = (x: number, y: number) => {
  const r = Math.hypot(x, y);
  const t = Math.atan2(y, x);
  return r < 0.62 * (1 + 0.25 * Math.sin(3 * t) + 0.15 * Math.cos(5 * t));
};

function ScatterView({ mode, step }: { mode: 'blob' | 'pi' | 'uneven'; step: number }) {
  const motion = useStageMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  const [state, setState] = useState({ n: 0, k: 0 });
  const target = step === 0 ? 200 : 5000;
  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d')!;
    const S = canvas.height - 20;
    const ox = (canvas.width - S) / 2;
    g.fillStyle = '#0d0d12';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = '#3a3a48';
    g.lineWidth = 2;
    g.strokeRect(ox, 10, S, S);
    g.strokeStyle = '#ff4fc8';
    g.beginPath();
    if (mode === 'pi') g.arc(ox, 10 + S, S, -Math.PI / 2, 0);
    else
      for (let i = 0; i <= 200; i += 1) {
        const t = (i / 200) * Math.PI * 2;
        const r = 0.62 * (1 + 0.25 * Math.sin(3 * t) + 0.15 * Math.cos(5 * t));
        const px = ox + S / 2 + (r * Math.cos(t) * S) / 2;
        const py = 10 + S / 2 - (r * Math.sin(t) * S) / 2;
        if (i) g.lineTo(px, py);
        else g.moveTo(px, py);
      }
    g.stroke();
    const rand = seeded(420 + run * 7 + (mode === 'pi' ? 1 : 0));
    let n = 0;
    let k = 0;
    let raf = 0;
    const batch = (count: number) => {
      for (let i = 0; i < count; i += 1) {
        let u = rand();
        let v = rand();
        if (mode === 'uneven') {
          u = 0.5 + (u - 0.5) * rand();
          v = 0.5 + (v - 0.5) * rand();
        }
        const inside = mode === 'pi' ? u * u + v * v <= 1 : inBlob(u * 2 - 1, v * 2 - 1);
        n += 1;
        if (inside) k += 1;
        g.fillStyle = inside ? '#8290ff' : '#4a4a54';
        const px = ox + u * S;
        const py = mode === 'pi' ? 10 + S - v * S : 10 + S - v * S;
        g.fillRect(px - 1.5, py - 1.5, 3, 3);
      }
      setState({ n, k });
    };
    const tick = () => {
      batch(Math.max(4, Math.round(target / 80)));
      if (n < target) raf = requestAnimationFrame(tick);
    };
    if (motion) raf = requestAnimationFrame(tick);
    else batch(target);
    return () => cancelAnimationFrame(raf);
  }, [mode, target, run, motion]);
  const share = state.n ? state.k / state.n : 0;
  const blobArea = useMemo(() => {
    // Точная площадь кляксы численно: ½∫r²dθ в долях квадрата 2 × 2.
    let a = 0;
    for (let i = 0; i < 4000; i += 1) {
      const t = (i / 4000) * Math.PI * 2;
      const r = 0.62 * (1 + 0.25 * Math.sin(3 * t) + 0.15 * Math.cos(5 * t));
      a += 0.5 * r * r * ((Math.PI * 2) / 4000);
    }
    return a / 4;
  }, []);
  return (
    <div className="c-split2">
      <canvas ref={ref} width={420} height={420} className="c-x-canvas" aria-label={`${state.n} точек, внутри ${state.k}`} />
      <div className="c-x-stack">
        <div className="c-x-cards">
          <div className="c-x-card">
            <b>Точек N</b>
            <strong>{state.n.toLocaleString('ru-RU')}</strong>
          </div>
          <div className="c-x-card">
            <b>Внутри k</b>
            <strong>{state.k.toLocaleString('ru-RU')}</strong>
          </div>
        </div>
        <p className="c-s-readout">
          {mode === 'pi' ? (
            <>
              π ≈ 4k / N = <b>{f(r3(4 * share))}</b> · истинное 3,142
            </>
          ) : (
            <>
              Доля площади ≈ k / N = <b>{f(r3(share))}</b> · точно {f(r3(blobArea))}
              {mode === 'uneven' ? ' — оценка уехала' : ''}
            </>
          )}
        </p>
        <button type="button" className="c-btn c-btn--small c-btn--ghost" onClick={() => setRun((r) => r + 1)}>
          Бросить заново
        </button>
      </div>
    </div>
  );
}

const SCENES_42: SceneDef[] = [
  {
    id: 'cover',
    title: 'Монте-Карло',
    layout: 'cover',
    beats: [
      <CoverTitle compact main="Площадь" accent="точками" lead="Не нужна формула площади — достаточно бросать точки и считать, сколько попало внутрь." />,
      <>Вопрос залу: как найти площадь кляксы неправильной формы, не зная никакой формулы?</>,
    ],
    View: ({ step }) => <Cover step={step} still={cover42} video={cover42v} poll={{ question: 'Площадь кляксы без формулы?', options: ['разбить на клетки', 'бросать точки', 'никак'] }} />,
  },
  {
    id: 'geom',
    title: 'Геометрическая вероятность',
    beats: [
      <>
        Точка брошена в квадрат равномерно. Вероятность попасть в фигуру — отношение площадей: <Num>P = S_F / S</Num>.
      </>,
    ],
    View: () => (
      <div className="c-x-cards">
        <div className="c-x-card">
          <b>Квадрат</b>
          <span>Площадь S — известна</span>
        </div>
        <div className="c-x-card" style={{ ['--i' as string]: 1 }}>
          <b>Фигура</b>
          <span>Площадь S_F — неизвестна, но умеем проверять «внутри/снаружи»</span>
        </div>
        <div className="c-x-card" style={{ ['--i' as string]: 2 }}>
          <b>Связь</b>
          <span>P(внутри) = S_F / S, а P оценивает частота k / N</span>
        </div>
      </div>
    ),
  },
  {
    id: 'blob',
    title: 'Клякса',
    beats: [<>200 точек — грубая оценка.</>, <>5000 точек: <Num>S_F ≈ S · k / N</Num>. Формула кляксы методу не нужна — только правило «внутри или снаружи».</>],
    View: ({ step }) => <ScatterView mode="blob" step={step} />,
  },
  {
    id: 'pi',
    title: 'Число π',
    beats: [
      <>Четверть круга радиуса 1 занимает π/4 квадрата. Точка внутри, если x² + y² ≤ 1.</>,
      <>
        Значит <Num>π ≈ 4k / N</Num>. Даже 5000 точек дают лишь один-два верных знака.
      </>,
    ],
    View: ({ step }) => <ScatterView mode="pi" step={step} />,
  },
  {
    id: 'uneven',
    title: 'Ловушка',
    beats: [<>Точки гуще к центру — частота перестаёт быть долей площади, и оценка смещается.</>, <>Равномерность бросков — главное условие метода.</>],
    View: ({ step }) => <ScatterView mode="uneven" step={step} />,
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Геометрия">
        <Num>P = S_F / S</Num>
      </Card>,
      <Card title="Монте-Карло">
        <Num>S_F ≈ S · k / N</Num>; для π — <Num>4k / N</Num>
      </Card>,
      <Card title="Условие">Точки строго равномерны по квадрату</Card>,
    ],
    View: () => <SummaryArt src={artArea} alt="Квадрат, четверть круга и случайные точки" />,
  },
];

export const Lecture42Stage = stageOf(SCENES_42, 'Урок «Площадь точками» в сценах');

/* =====================================================================
   4.3 Точность ~ 1/√N
   ===================================================================== */

function estimates(N: number, runs: number, seed: number) {
  const rand = seeded(seed);
  return Array.from({ length: runs }, () => {
    let k = 0;
    for (let i = 0; i < N; i += 1) {
      const x = rand();
      const y = rand();
      if (x * x + y * y <= 1) k += 1;
    }
    return (4 * k) / N;
  });
}

function hist(values: number[], lo: number, hi: number, bins: number) {
  const out = Array.from({ length: bins }, () => 0);
  values.forEach((v) => {
    const i = Math.floor(((v - lo) / (hi - lo)) * bins);
    if (i >= 0 && i < bins) out[i] += 1;
  });
  return out.map((c) => c / values.length);
}

const NS43 = [100, 400, 1600, 6400];
function SpreadView43({ step }: SceneViewProps) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (step === 0) setI(0);
    if (step === 1) setI(2);
  }, [step]);
  const N = NS43[i];
  const vals = useMemo(() => estimates(N, 200, 4300 + N), [N]);
  const m = vals.reduce((a, b) => a + b, 0) / vals.length;
  const sd = Math.sqrt(vals.reduce((a, b) => a + (b - m) ** 2, 0) / vals.length);
  return (
    <div className="c-x-stack">
      <DistSvg probs={hist(vals, 2.6, 3.7, 44)} label={`200 оценок π по ${N} точек`} height={300} labelEvery={100} yMax={0.35}>
        {[2.75, 3, 3.14159, 3.25, 3.5].map((t) => (
          <text key={t} x={16 + ((t - 2.6) / 1.1) * 608} y={292} className="c-ch-tick" style={t === 3.14159 ? { fill: '#ff8fdc' } : undefined}>
            {t === 3.14159 ? 'π' : f(t)}
          </text>
        ))}
      </DistSvg>
      <StageSlider label="Точек в одной оценке N" value={i} min={0} max={NS43.length - 1} show={N.toLocaleString('ru-RU')} onChange={setI} />
      <p className="c-s-readout">
        Разброс оценок σ ≈ <b>{f(r3(sd))}</b> · по формуле 4√(p(1 − p)/N) = <b>{f(r3(4 * Math.sqrt((0.7854 * 0.2146) / N)))}</b>
      </p>
    </div>
  );
}

function PriceView() {
  const rows = [
    { digits: '3', err: 0.3, N: 100 },
    { digits: '3,1', err: 0.03, N: 10000 },
    { digits: '3,14', err: 0.003, N: 1000000 },
    { digits: '3,141', err: 0.0003, N: 100000000 },
  ];
  return (
    <table className="c-x-table">
      <tbody>
        <tr>
          <th>надёжно</th>
          {rows.map((r) => (
            <td key={r.digits}>{r.digits}</td>
          ))}
        </tr>
        <tr>
          <th>ошибка</th>
          {rows.map((r) => (
            <td key={r.digits}>±{f(r.err)}</td>
          ))}
        </tr>
        <tr>
          <th>точек N</th>
          {rows.map((r) => (
            <td key={r.digits} className="is-hot">
              {r.N.toLocaleString('ru-RU')}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

function DimsView() {
  const dims = [1, 2, 3, 5, 10];
  return (
    <HistBars
      values={dims.map((d) => Math.log10(10 ** d))}
      labels={dims.map((d) => `${d}D`)}
      max={10}
      theory={{ value: 6, label: 'Монте-Карло: 10⁶ точек в любой размерности' }}
      format={(v) => `10^${Math.round(v)}`}
      height={280}
      label="Узлов сетки 10 на ось против миллиона точек Монте-Карло"
    />
  );
}

const SCENES_43: SceneDef[] = [
  {
    id: 'cover',
    title: 'Точность',
    layout: 'cover',
    beats: [
      <CoverTitle compact main="Точность" accent="1/√N" lead="Оценка случайна. Насколько она ошибается и сколько стоит каждый следующий знак?" />,
      <>Вопрос залу: 10 000 случайных точек. Сколько знаков π получится надёжно?</>,
    ],
    View: ({ step }) => <Cover step={step} still={cover43} video={cover43v} poll={{ question: '10 000 точек. Сколько знаков π?', options: ['3,1', '3,14', '3,1415'] }} />,
  },
  {
    id: 'spread',
    title: 'Оценка случайна',
    beats: [
      <>Запустим метод 200 раз по 100 точек — 200 разных чисел. У оценки есть разброс.</>,
      <>
        Больше точек — уже горб. <b>Стандартная ошибка</b> <Num>σ = S · √(p(1 − p) / N)</Num>.
      </>,
    ],
    View: SpreadView43,
  },
  {
    id: 'price',
    title: 'Цена знака',
    beats: [<>Ошибка ∝ 1/√N: вдвое точнее — ×4 точек, на один знак — ×100.</>, <>Это ответ на вопрос из начала: 10 000 точек — надёжно только 3,1.</>],
    View: PriceView,
  },
  {
    id: 'dims',
    title: 'Размерность',
    beats: [<>Но скорость 1/√N не зависит от размерности. Сетка из 10 точек на ось в 10-мерной задаче — 10¹⁰ узлов.</>, <>Поэтому Монте-Карло — в физике, финансах и трассировке лучей.</>],
    View: DimsView,
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Ошибка">
        <Num>σ = S√(p(1 − p)/N)</Num> ∝ 1/√N
      </Card>,
      <Card title="Цена">×10 точности — ×100 точек</Card>,
      <Card title="Сила">Скорость не зависит от размерности</Card>,
    ],
    View: () => <SummaryArt src={artPrecision} alt="Три мишени с всё более кучными попаданиями" />,
  },
];

export const Lecture43Stage = stageOf(SCENES_43, 'Урок «Точность ~ 1/√n» в сценах');

/* =====================================================================
   4.4 Метод индикаторов
   ===================================================================== */

const FACE = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

function IndicatorView({ step }: SceneViewProps) {
  const [rolls, setRolls] = useState<number[]>([]);
  const add = (n: number) => setRolls((prev) => [...prev, ...Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6))].slice(-3000));
  const ind = rolls.map((v): number => (v === 6 ? 1 : 0));
  const run = ind.map((_, i) => [i + 1, ind.slice(0, i + 1).reduce((a, b) => a + b, 0) / (i + 1)] as const).filter((_, i) => i < 30 || i % 10 === 0);
  return (
    <div className="c-x-stack">
      <div className="c-x-row">
        <span className="c-x-label">кубик</span>
        <span className="c-dice-row">{rolls.slice(-16).map((v, i) => <span key={i}>{FACE[v - 1]}</span>)}</span>
      </div>
      <div className="c-x-row">
        <span className="c-x-label">I(6)</span>
        <Bits values={ind.slice(-16)} size={32} />
      </div>
      <div className="c-actions">
        <button type="button" className="c-btn c-btn--small" onClick={() => add(1)}>
          Бросить
        </button>
        <button type="button" className="c-btn c-btn--small c-btn--ghost" onClick={() => add(500)}>
          +500
        </button>
      </div>
      {step >= 1 && rolls.length > 2 ? (
        <Plot
          label="Среднее индикаторов → 1/6"
          xMin={1}
          xMax={Math.max(10, rolls.length)}
          yMin={0}
          yMax={0.5}
          yTicks={[0, 1 / 6, 0.5]}
          hLines={[{ y: 1 / 6, label: 'P = 1/6', tone: 'theory' }]}
          lines={[{ points: run, tone: 'accent' }]}
          height={200}
        />
      ) : null}
    </div>
  );
}

function CountView() {
  const [runs, setRuns] = useState<number[]>([]);
  const add = (n: number) =>
    setRuns((prev) => [...prev, ...Array.from({ length: n }, () => Array.from({ length: 10 }, (): number => (Math.random() < 1 / 6 ? 1 : 0)).reduce((a, b) => a + b, 0))]);
  const mean = runs.length ? runs.reduce((a, b) => a + b, 0) / runs.length : 0;
  return (
    <div className="c-x-stack">
      <p className="c-x-big">
        E(X) = 10 · <em>1/6</em> ≈ 1,67
      </p>
      <div className="c-actions">
        <button type="button" className="c-btn c-btn--small" onClick={() => add(1)}>
          10 бросков
        </button>
        <button type="button" className="c-btn c-btn--small c-btn--ghost" onClick={() => add(1000)}>
          +1000 серий
        </button>
      </div>
      {runs.length ? (
        <p className="c-s-readout">
          Серий: {runs.length.toLocaleString('ru-RU')} · последняя X = {runs[runs.length - 1]} · среднее <b>{f(r2(mean))}</b>
        </p>
      ) : null}
    </div>
  );
}

function HatsView({ step }: SceneViewProps) {
  const [n, setN] = useState(6);
  const [perm, setPerm] = useState<number[]>(() => Array.from({ length: 6 }, (_, i) => i));
  const [log, setLog] = useState<number[]>([]);
  const shuffle = (count: number) => {
    let last: number[] = [];
    const fixed: number[] = [];
    for (let r = 0; r < count; r += 1) {
      const p = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [p[i], p[j]] = [p[j], p[i]];
      }
      fixed.push(p.filter((v, i) => v === i).length);
      last = p;
    }
    setPerm(last);
    setLog((prev) => [...prev, ...fixed]);
  };
  useEffect(() => {
    setPerm(Array.from({ length: n }, (_, i) => i));
    setLog([]);
  }, [n]);
  const mean = log.length ? log.reduce((a, b) => a + b, 0) / log.length : 0;
  return (
    <div className="c-x-stack">
      <div className="c-x-row">
        {perm.map((hat, guest) => (
          <span key={guest} className={'c-hat' + (hat === guest && log.length ? ' is-own' : '')}>
            <small>гость {guest + 1}</small>
            шляпа {hat + 1}
          </span>
        ))}
      </div>
      <div className="c-actions">
        <button type="button" className="c-btn c-btn--small" onClick={() => shuffle(1)}>
          Раздать шляпы
        </button>
        <button type="button" className="c-btn c-btn--small c-btn--ghost" onClick={() => shuffle(2000)}>
          +2000 раздач
        </button>
      </div>
      {step >= 1 ? <StageSlider label="Гостей n" value={n} min={2} max={10} onChange={setN} /> : null}
      {log.length ? (
        <p className="c-s-readout">
          Своих шляп в среднем: <b>{f(r2(mean))}</b> за {log.length.toLocaleString('ru-RU')} раздач
        </p>
      ) : null}
    </div>
  );
}

const SCENES_44: SceneDef[] = [
  {
    id: 'cover',
    title: 'Индикаторы',
    layout: 'cover',
    beats: [
      <CoverTitle compact main="Метод" accent="индикаторов" lead="Превращаем «да/нет» в 0 и 1 — и вероятность становится средним." />,
      <>Вопрос залу: 10 бросков кубика. Сколько в среднем выпадет шестёрок?</>,
    ],
    View: ({ step }) => <Cover step={step} still={cover44} video={cover44v} poll={{ question: '10 бросков. Сколько шестёрок в среднем?', options: ['1', '≈ 1,67', '6'] }} />,
  },
  {
    id: 'indicator',
    title: 'Индикатор',
    beats: [
      <>
        <b>Индикатор</b> события A: <Num>I_A = 1</Num>, если A произошло, иначе 0. Здесь A — «выпала шестёрка».
      </>,
      <>
        <Num>E(I_A) = P(A)</Num>: среднее индикаторов — это частота, и она сходится к 1/6.
      </>,
    ],
    View: IndicatorView,
  },
  {
    id: 'count',
    title: 'Сумма индикаторов',
    beats: [
      <>
        Число шестёрок X = I₁ + … + I₁₀. Матожидание суммы — сумма матожиданий: <Num>E(X) = 10/6</Num>.
      </>,
    ],
    View: CountView,
  },
  {
    id: 'hats',
    title: 'Задача о шляпах',
    beats: [
      <>
        n гостей разбирают шляпы наугад. Каждый получает свою с вероятностью 1/n — <Num>E = n · 1/n = 1</Num>.
      </>,
      <>При любом n! Хотя события зависимы — независимость для матожидания суммы не нужна.</>,
    ],
    notes: <p>Попросите зал угадать ответ для 100 гостей до раздачи. Большинство скажет «почти ноль».</p>,
    View: HatsView,
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Индикатор">
        <Num>E(I_A) = P(A)</Num>, <Num>D(I_A) = P(1 − P)</Num>
      </Card>,
      <Card title="Вероятность">Оценивается средним индикаторов — частотой</Card>,
      <Card title="Счёт">
        <Num>E(I₁ + … + Iₙ) = ΣP(Aᵢ)</Num> — без независимости
      </Card>,
    ],
    View: () => <SummaryArt src={artIndicator} alt="Ряд индикаторов 1 и 0 и кубик" />,
  },
];

export const Lecture44Stage = stageOf(SCENES_44, 'Урок «Метод индикаторов» в сценах');
