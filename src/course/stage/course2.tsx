/** Лекции курса 2 «Распределения» в виде сцен. */
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { formatShare, formatStatistic as f } from '../../lib/format';
import { binomial, choose, normalPdf } from '../lectures/lectureMath';
import { Coin3D } from '../lectures/Coin3D';
import cover21v from '../art/cover-21.webm';
import cover21 from '../art/cover-21.webp';
import cover22v from '../art/cover-22.webm';
import cover22 from '../art/cover-22.webp';
import cover23v from '../art/cover-23.webm';
import cover23 from '../art/cover-23.webp';
import cover24v from '../art/cover-24.webm';
import cover24 from '../art/cover-24.webp';
import artBernoulli from '../art/lesson-bernoulli.webp';
import artMoments from '../art/lesson-moments.webp';
import artNormal from '../art/lesson-normal.webp';
import artWalk from '../art/lesson-walk.webp';
import { Bits, DistSvg, Plot } from './charts';
import { Card, Cover, CoverTitle, HistBars, Num, normalCdf, seeded, StageSlider, stageOf, SummaryArt, useTween } from './kit';
import { type SceneDef, type SceneViewProps, useStageMotion } from './Stage';

const r2 = (v: number) => Math.round(v * 100) / 100;
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number) => String(n).split('').map((d) => SUP[Number(d)]).join('');

/* =====================================================================
   2.1 Бернулли и биномиальное
   ===================================================================== */

function CoinView({ step }: SceneViewProps) {
  const [flips, setFlips] = useState<number[]>([]);
  const heads = flips.filter((v) => v === 1).length;
  return (
    <div className="c-x-stack">
      <Coin3D onFlip={(h) => setFlips((prev) => [...prev, h ? 1 : 0].slice(-24))} />
      <div className="c-x-row">
        <span className="c-x-label">Броски</span>
        {flips.length ? <Bits values={flips} render={(v) => (v ? 'О' : 'Р')} /> : <span className="c-s-qhint">Подбросьте монету</span>}
      </div>
      {step >= 1 && flips.length ? (
        <p className="c-s-readout">
          Успехов (орёл): <b>{heads}</b> из {flips.length} · доля <b>{formatShare(heads / flips.length)}</b> · вероятность p = <b>0,5</b>
        </p>
      ) : null}
    </div>
  );
}

/** Доска из m уровней: путь шарика рисуется по шагам, буквы П/Л появляются под ним. */
const M_PATH = 4;
function PathView({ step }: SceneViewProps) {
  const motion = useStageMotion();
  const [word, setWord] = useState<number[]>([1, 0, 1, 1]);
  const [run, setRun] = useState(0);
  // Путь прорисовывается заново при каждом «Новом пути»: шарик спускается уровень за уровнем (~1,2 с).
  const [shown, setShown] = useState(motion ? 0 : M_PATH);
  useEffect(() => {
    if (!motion) {
      setShown(M_PATH);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      const v = Math.min(M_PATH, ((performance.now() - start) / 1200) * M_PATH);
      setShown(v);
      if (v < M_PATH) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, motion]);
  const W = 520;
  const sx = 80;
  const sy = 62;
  const cx = W / 2;
  const P = (level: number, rights: number) => ({ x: cx + (rights - level / 2) * sx, y: 40 + level * sy });
  const pts = [P(0, 0)];
  let r = 0;
  word.forEach((w, i) => {
    r += w;
    pts.push(P(i + 1, r));
  });
  const full = Math.floor(shown);
  const frac = shown - full;
  const head = full < M_PATH ? { x: pts[full].x + (pts[full + 1].x - pts[full].x) * frac, y: pts[full].y + (pts[full + 1].y - pts[full].y) * frac } : pts[M_PATH];
  const X = word.reduce((s, v) => s + v, 0);
  const sameCell = useMemo(() => {
    const out: string[] = [];
    for (let mask = 0; mask < 16; mask += 1) {
      const bits = [3, 2, 1, 0].map((b) => (mask >> b) & 1);
      if (bits.reduce((s, v) => s + v, 0) === X) out.push(bits.map((b) => (b ? 'П' : 'Л')).join(''));
    }
    return out;
  }, [X]);
  const newPath = () => {
    setWord(Array.from({ length: M_PATH }, () => (Math.random() < 0.5 ? 1 : 0)));
    setRun((v) => v + 1);
  };
  return (
    <div className="c-x-stack">
      <svg viewBox={`0 0 ${W} 360`} className="c-ch" role="img" aria-label={`Путь ${word.map((b) => (b ? 'П' : 'Л')).join('')} в ячейку ${X}`}>
        {Array.from({ length: M_PATH }, (_, level) =>
          Array.from({ length: level + 1 }, (_, k) => {
            const p = P(level, k);
            return <circle key={`${level}-${k}`} cx={p.x} cy={p.y + 22} r={6} fill="#c9ceff" opacity={0.7} />;
          }),
        )}
        {Array.from({ length: M_PATH + 1 }, (_, k) => {
          const p = P(M_PATH, k);
          return (
            <g key={k}>
              <rect x={p.x - 30} y={p.y + 6} width={60} height={44} rx={10} fill={step >= 1 && k === X ? '#3a1838' : '#1f1f26'} stroke={step >= 1 && k === X ? '#ff4fc8' : '#2e2e34'} />
              <text x={p.x} y={p.y + 35} className="c-ch-tick" style={{ fontSize: 16, fill: '#fff' }}>
                {k}
              </text>
            </g>
          );
        })}
        <polyline points={[...pts.slice(0, full + 1), head].map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#8290ff" strokeWidth={4} strokeLinejoin="round" />
        <circle cx={head.x} cy={head.y} r={14} fill="url(#glass21)" />
        <defs>
          <radialGradient id="glass21" cx="35%" cy="35%">
            <stop offset="0%" stopColor="#c9ceff" />
            <stop offset="60%" stopColor="#4a5cff" />
            <stop offset="100%" stopColor="#ff4fc8" />
          </radialGradient>
        </defs>
      </svg>
      <div className="c-x-row">
        <span className="c-x-label">Путь</span>
        <Bits values={word.slice(0, Math.ceil(shown - 1e-9))} render={(v) => (v ? 'П' : 'Л')} size={40} />
        <button type="button" className="c-btn c-btn--small c-btn--ghost" onClick={newPath}>
          Новый путь
        </button>
      </div>
      {step >= 2 ? (
        <p className="c-s-readout">
          В ячейку {X} ведут <b>{sameCell.length}</b> = C(4, {X}) путей: {sameCell.join(', ')}
        </p>
      ) : null}
    </div>
  );
}

function PascalView({ step }: SceneViewProps) {
  const rows = step === 0 ? 3 : step === 1 ? 5 : 8;
  return (
    <div className="c-pascal" role="img" aria-label={`Треугольник Паскаля, ${rows} строк`}>
      {Array.from({ length: rows }, (_, m) => (
        <div key={m} className="c-pascal-row">
          {Array.from({ length: m + 1 }, (_, k) => {
            const hot = step >= 1 && ((m === 4 && k === 2) || (m === 3 && (k === 1 || k === 2)));
            return (
              <span key={k} className={'c-pascal-cell' + (hot ? (m === 4 ? ' is-sum' : ' is-part') : '')} style={{ '--i': m * 2 + k } as CSSProperties}>
                {choose(m, k)}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function FormulaView({ step }: SceneViewProps) {
  const [m, setM] = useState(4);
  const [p, setP] = useState(0.5);
  const [k, setK] = useState(2);
  useEffect(() => {
    if (step === 0) {
      setM(4);
      setP(0.5);
      setK(2);
    }
  }, [step]);
  const probs = binomial(m, p);
  const kk = Math.min(k, m);
  return (
    <div className="c-x-stack">
      <DistSvg probs={probs} hot={[kk]} label={`Биномиальное распределение B(${m}; ${f(p)})`} showValues={m <= 10} height={280} />
      <p className="c-s-readout">
        P(X = {kk}) = C({m}, {kk}) · {f(p)}
        {sup(kk)} · {f(r2(1 - p))}
        {sup(m - kk)} = {choose(m, kk)} · {f(r3(p ** kk * (1 - p) ** (m - kk)))} = <b>{f(r3(probs[kk]))}</b>
      </p>
      {step >= 1 ? (
        <div className="c-x-cards">
          <StageSlider label="Уровней m" value={m} min={1} max={20} onChange={setM} />
          <StageSlider label="Вероятность вправо p" value={p} min={0.05} max={0.95} step={0.05} onChange={setP} />
          <StageSlider label="Ячейка k" value={kk} min={0} max={m} onChange={setK} />
        </div>
      ) : null}
    </div>
  );
}

function TrapView21() {
  return (
    <div className="c-x-stack">
      <HistBars values={[1 / 16, 6 / 16]} labels={['один путь', 'все 6 путей']} max={0.45} format={(v) => `${Math.round(v * 16)}/16`} highlight={[1]} height={260} label="1/16 против 6/16" />
      <div className="c-x-row">
        <span className="c-x-label">Пути</span>
        {['ППЛЛ', 'ПЛПЛ', 'ПЛЛП', 'ЛППЛ', 'ЛПЛП', 'ЛЛПП'].map((w, i) => (
          <span key={w} className="c-bit is-on" style={{ width: 'auto', padding: '6px 10px', height: 'auto', fontSize: 16, '--i': i } as CSSProperties}>
            {w}
          </span>
        ))}
      </div>
    </div>
  );
}

const SCENES_21: SceneDef[] = [
  {
    id: 'cover',
    title: 'Пути',
    layout: 'cover',
    beats: [
      <CoverTitle compact main="Бернулли" accent="и биномиальное" lead="Шарик на каждом штырьке выбирает: вправо или влево. Считаем пути — получаем формулу вероятности каждой ячейки." />,
      <>Вопрос залу: монету бросают 4 раза. Что вероятнее — ровно 2 орла или все 4?</>,
    ],
    notes: <p>Большинство чувствует, что 2 орла вероятнее, но не знает во сколько раз. Ответ — в 6 раз (6/16 против 1/16), он появится в сцене 5.</p>,
    View: ({ step }) => <Cover step={step} still={cover21} video={cover21v} poll={{ question: '4 броска. Что вероятнее?', options: ['2 орла', '4 орла', 'одинаково'] }} />,
  },
  {
    id: 'bernoulli',
    title: 'Два исхода',
    beats: [
      <>
        <b>Испытание Бернулли</b> — опыт с двумя исходами: «успех» с вероятностью <Num>p</Num>, «неудача» — <Num>1 − p</Num>.
      </>,
      <>Бросайте монету: доля орлов колеблется, а вероятность p = 0,5 не меняется.</>,
      <>
        Броски <b>независимы</b>: монета и штырёк «не помнят», что было раньше.
      </>,
    ],
    notes: <p>Попросите зал подсказать другие испытания Бернулли: попадание в цель, брак детали, ответ «да/нет».</p>,
    View: CoinView,
  },
  {
    id: 'path',
    title: 'Пути и ячейки',
    beats: [
      <>Шарик проходит 4 уровня. Его путь — слово из букв П и Л.</>,
      <>
        Номер ячейки X — <b>число букв П</b> в слове.
      </>,
      <>
        Разные пути ведут в одну ячейку. Их число — <Num>C(m, k) = m! / (k!(m − k)!)</Num>: выбираем, на каких k уровнях будет П.
      </>,
    ],
    View: PathView,
  },
  {
    id: 'pascal',
    title: 'Треугольник Паскаля',
    beats: [
      <>Выпишем числа путей по строкам: 1; 1 1; 1 2 1…</>,
      <>
        В ячейку k уровня m можно прийти только из k − 1 и k: <Num>C(m, k) = C(m−1, k−1) + C(m−1, k)</Num>. Здесь 3 + 3 = 6.
      </>,
      <>Получился треугольник Паскаля — он буквально повторяет форму доски.</>,
    ],
    View: PascalView,
  },
  {
    id: 'formula',
    title: 'Формула Бернулли',
    beats: [
      <>
        Один путь с k поворотами вправо: <Num>p^k · (1 − p)^(m−k)</Num> — перемножаем независимые шаги. Путей C(m, k) — складываем:
        <br />
        <Num>P(X = k) = C(m, k) · p^k · (1 − p)^(m−k)</Num>
      </>,
      <>
        Это <b>биномиальное распределение</b> B(m, p). Двигайте m, p и k.
      </>,
    ],
    notes: <p>При p ≠ 0,5 гистограмма перекашивается — спросите, куда сдвинется «горб» при p = 0,8.</p>,
    View: FormulaView,
  },
  {
    id: 'trap',
    title: 'Ловушка',
    beats: [
      <>
        Частая ошибка — забыть множитель C(m, k). Для двух орлов из четырёх это дало бы <Num>1/16</Num> вместо <Num>6/16</Num>.
      </>,
    ],
    View: TrapView21,
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Испытание">Два исхода: успех p, неудача 1 − p; испытания независимы</Card>,
      <Card title="Пути">
        В ячейку k ведут <Num>C(m, k)</Num> путей — числа треугольника Паскаля
      </Card>,
      <Card title="Формула">
        <Num>P(X = k) = C(m, k) p^k (1 − p)^(m−k)</Num>
      </Card>,
    ],
    View: () => <SummaryArt src={artBernoulli} alt="Путь шарика через штырьки и монета" />,
  },
];

export const Lecture21Stage = stageOf(SCENES_21, 'Урок «Бернулли и биномиальное» в сценах');

/* =====================================================================
   2.2 Матожидание и дисперсия
   ===================================================================== */

function ExpectView({ step }: SceneViewProps) {
  const [p, setP] = useState(0.5);
  const m = 10;
  const probs = binomial(m, p);
  const E = m * p;
  const slot = (640 - 32) / (m + 1);
  const x = 16 + (E + 0.5) * slot;
  return (
    <div className="c-x-stack">
      <DistSvg probs={probs} label={`B(10; ${f(p)}), E = ${f(E)}`} height={290} yMax={0.42}>
        <line x1={x} x2={x} y1={10} y2={262} stroke="#ff4fc8" strokeWidth={3} strokeDasharray="7 5" />
        <polygon points={`${x - 10},282 ${x + 10},282 ${x},264`} fill="#ff4fc8" />
        <text x={x} y={8} className="c-ch-bandtext">
          E(X) = {f(r2(E))}
        </text>
      </DistSvg>
      {step >= 1 ? <StageSlider label="Вероятность успеха p" value={p} min={0.05} max={0.95} step={0.05} onChange={setP} /> : null}
      {step >= 2 ? (
        <p className="c-s-readout">
          E(X) = Σ k · P(X = k) = {probs.map((q, k) => (q > 0.02 ? `${k}·${f(r2(q))}` : null)).filter(Boolean).slice(0, 4).join(' + ')} + … = <b>{f(r2(E))}</b> = mp
        </p>
      ) : null}
    </div>
  );
}

function IndicatorsView({ step }: SceneViewProps) {
  const m = 10;
  const p = 0.3;
  const [series, setSeries] = useState<number[][]>([]);
  const play = (count: number) =>
    setSeries((prev) => [...prev, ...Array.from({ length: count }, () => Array.from({ length: m }, () => (Math.random() < p ? 1 : 0)))].slice(-2000));
  const last = series[series.length - 1];
  const sums = series.map((s) => s.reduce((a, b) => a + b, 0));
  const running = sums.map((_, i) => [i + 1, sums.slice(0, i + 1).reduce((a, b) => a + b, 0) / (i + 1)] as const);
  return (
    <div className="c-x-stack">
      <div className="c-x-row">
        <span className="c-x-label">I₁…I₁₀</span>
        {last ? <Bits values={last} /> : <span className="c-s-qhint">Нажмите «Серия»</span>}
        {last ? (
          <span className="c-s-num" style={{ fontSize: 22 }}>
            X = {sums[sums.length - 1]}
          </span>
        ) : null}
      </div>
      <div className="c-actions">
        <button type="button" className="c-btn c-btn--small" onClick={() => play(1)}>
          Серия из 10
        </button>
        <button type="button" className="c-btn c-btn--small c-btn--ghost" onClick={() => play(100)}>
          +100 серий
        </button>
        <button type="button" className="c-btn c-btn--small c-btn--ghost" onClick={() => setSeries([])}>
          Сначала
        </button>
      </div>
      {step >= 1 && series.length > 1 ? (
        <Plot
          label="Среднее X по сериям"
          xMin={1}
          xMax={Math.max(10, series.length)}
          yMin={0}
          yMax={6}
          yTicks={[0, 3, 6]}
          hLines={[{ y: m * p, label: 'mp = 3', tone: 'theory' }]}
          lines={[{ points: running, tone: 'accent' }]}
          height={220}
        />
      ) : null}
    </div>
  );
}

function VarianceView({ step }: SceneViewProps) {
  const [p, setP] = useState(0.3);
  const curve = Array.from({ length: 101 }, (_, i) => [i / 100, (i / 100) * (1 - i / 100)] as const);
  return (
    <div className="c-x-stack">
      <Plot
        label="Парабола p(1 − p)"
        xMin={0}
        xMax={1}
        yMin={0}
        yMax={0.3}
        xTicks={[0, 0.25, 0.5, 0.75, 1]}
        yTicks={[0, 0.1, 0.2, 0.25]}
        lines={[{ points: curve, tone: 'accent', width: 3 }]}
        dots={[{ x: p, y: p * (1 - p), tone: 'theory', label: f(r3(p * (1 - p))) }]}
        height={260}
        xLabel="p"
      />
      <StageSlider label="p" value={p} min={0} max={1} step={0.05} onChange={setP} />
      {step >= 1 ? (
        <p className="c-s-readout">
          Одно испытание: D(I) = p(1 − p) = <b>{f(r3(p * (1 - p)))}</b> · m = 10: D(X) = mp(1 − p) = <b>{f(r2(10 * p * (1 - p)))}</b>
        </p>
      ) : null}
    </div>
  );
}

function TheoryView({ step }: SceneViewProps) {
  const [n, setN] = useState(20);
  useEffect(() => {
    if (step === 1) setN(2000);
  }, [step]);
  const m = 10;
  const p = 0.3;
  const sample = useMemo(() => {
    const rand = seeded(220 + n);
    return Array.from({ length: n }, () => Array.from({ length: m }, (): number => (rand() < p ? 1 : 0)).reduce((a, b) => a + b, 0));
  }, [n]);
  const mean = sample.reduce((a, b) => a + b, 0) / n;
  const v = sample.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
  return (
    <div className="c-x-stack">
      <HistBars
        values={[mean, m * p, v, m * p * (1 - p)]}
        labels={['среднее выборки', 'E(X) = mp', 'D выборки', 'D(X) = mp(1−p)']}
        highlight={[1, 3]}
        max={3.6}
        format={(x) => f(r2(x))}
        height={260}
        label={`Выборка из ${n} шариков против формул`}
      />
      <StageSlider label="Шариков" value={n} min={10} max={2000} step={10} onChange={setN} />
    </div>
  );
}

function TrapView22() {
  return (
    <HistBars values={[2 * 2.1, 4 * 2.1]} labels={['«D(X) + D(X)» = 2D', 'D(X + X) = D(2X) = 4D']} highlight={[1]} max={10} format={(x) => f(r2(x))} height={280} label="Для зависимых величин дисперсии не складываются" />
  );
}

const SCENES_22: SceneDef[] = [
  {
    id: 'cover',
    title: 'Центр и разброс',
    layout: 'cover',
    beats: [
      <CoverTitle compact main="Матожидание" accent="и дисперсия" lead="Где центр распределения и насколько оно рассыпано — без единого опыта, по формулам." />,
      <>Вопрос залу: монету бросают 10 раз. Сколько орлов «в среднем»? А насколько обычно отклоняются от этого?</>,
    ],
    View: ({ step }) => <Cover step={step} still={cover22} video={cover22v} poll={{ question: '10 бросков. Сколько орлов в среднем?', options: ['5', 'ровно 5 всегда', 'не предсказать'] }} />,
  },
  {
    id: 'expect',
    title: 'Центр масс',
    beats: [
      <>
        <b>Матожидание</b> E(X) — центр масс распределения: значения взвешены вероятностями.
      </>,
      <>Двигайте p — столбики перетекают, центр масс едет следом.</>,
      <>
        <Num>E(X) = Σ k · P(X = k)</Num>. Для биномиального это ровно <Num>mp</Num>.
      </>,
    ],
    notes: <p>Это тот же центр масс, что в уроке 1.2, только вместо частот — вероятности.</p>,
    View: ExpectView,
  },
  {
    id: 'indicators',
    title: 'Почему mp',
    beats: [
      <>
        Запишем X = I₁ + … + I₁₀, где Iⱼ = 1, если на уровне j успех. Каждое <Num>E(Iⱼ) = p</Num>.
      </>,
      <>
        Матожидание суммы — сумма матожиданий, <b>всегда</b>. Среднее по сериям сходится к <Num>mp = 3</Num>.
      </>,
    ],
    View: IndicatorsView,
  },
  {
    id: 'variance',
    title: 'Дисперсия',
    beats: [
      <>
        Разброс одного испытания: <Num>D(I) = p(1 − p)</Num>. Максимум — при p = 0,5, ноль — при p = 0 или 1.
      </>,
      <>
        Для <b>независимых</b> слагаемых дисперсии складываются: <Num>D(X) = mp(1 − p)</Num>.
      </>,
    ],
    View: VarianceView,
  },
  {
    id: 'theory',
    title: 'Теория и опыт',
    beats: [
      <>E и D — свойства распределения, их считают по формулам. Среднее и дисперсия выборки — их оценки по опыту.</>,
      <>Чем больше шариков, тем ближе оценки к формулам.</>,
    ],
    View: TheoryView,
  },
  {
    id: 'trap',
    title: 'Ловушка',
    beats: [
      <>
        Складывать дисперсии <b>зависимых</b> величин нельзя. Для X + X = 2X дисперсия в 4 раза больше, а не в 2.
      </>,
    ],
    View: TrapView22,
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Матожидание">
        <Num>E(X) = Σ k P(X = k)</Num>; для B(m, p) — <Num>mp</Num>
      </Card>,
      <Card title="Дисперсия">
        <Num>D(X) = mp(1 − p)</Num>, максимум при p = 0,5
      </Card>,
      <Card title="Правила">E суммы — всегда сумма E. D суммы — сумма D только для независимых</Card>,
    ],
    View: () => <SummaryArt src={artMoments} alt="Стеклянные столбики биномиального распределения и хромовая опора в среднем" />,
  },
];

export const Lecture22Stage = stageOf(SCENES_22, 'Урок «Матожидание и дисперсия» в сценах');

/* =====================================================================
   2.3 Случайное блуждание
   ===================================================================== */

const walk = (k: number, rand: () => number) => {
  const pts: [number, number][] = [[0, 0]];
  let s = 0;
  for (let i = 1; i <= k; i += 1) {
    s += rand() < 0.5 ? 1 : -1;
    pts.push([i, s]);
  }
  return pts;
};

function OneWalkView({ step }: SceneViewProps) {
  const motion = useStageMotion();
  const [seed, setSeed] = useState(7);
  const pts = useMemo(() => walk(100, seeded(seed)), [seed]);
  // Блуждание рисуется шаг за шагом (~1,8 с); без движения — сразу целиком.
  const [visible, setVisible] = useState(motion ? 0 : 100);
  useEffect(() => {
    if (!motion) {
      setVisible(100);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      const v = Math.min(100, Math.round((performance.now() - start) / 18));
      setVisible(v);
      if (v < 100) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seed, motion]);
  const part = pts.slice(0, Math.max(1, visible) + 1);
  const last = part[part.length - 1];
  return (
    <div className="c-x-stack">
      <Plot
        label={`Блуждание, 100 шагов, итог ${last[1]}`}
        xMin={0}
        xMax={100}
        yMin={-25}
        yMax={25}
        xTicks={[0, 25, 50, 75, 100]}
        yTicks={[-20, -10, 0, 10, 20]}
        lines={[{ points: part, tone: 'accent', width: 3 }]}
        dots={[{ x: last[0], y: last[1], tone: 'theory', label: `S = ${last[1]}` }]}
        height={290}
        xLabel="шаг k"
      />
      <div className="c-actions">
        <button type="button" className="c-btn c-btn--small" onClick={() => setSeed((s) => s + 1)}>
          Новое блуждание
        </button>
      </div>
      {step >= 1 ? <p className="c-s-readout">Каждый шаг: орёл +1, решка −1. Положение Sₖ — сумма шагов.</p> : null}
    </div>
  );
}

function GaltonLinkView() {
  const k = 10;
  const probs = binomial(k, 0.5);
  const slot = (640 - 32) / (k + 1);
  return (
    <DistSvg probs={probs} label="X — шаги вправо, S = 2X − k" height={300} labelEvery={1}>
      {probs.map((_, x) => (
        <text key={x} x={16 + (x + 0.5) * slot} y={296} className="c-ch-tick" style={{ fill: '#ff8fdc' }}>
          {2 * x - k}
        </text>
      ))}
      <text x={6} y={270} className="c-ch-tick" style={{ textAnchor: 'start' }}>
        X
      </text>
      <text x={6} y={296} className="c-ch-tick" style={{ textAnchor: 'start', fill: '#ff8fdc' }}>
        S
      </text>
    </DistSvg>
  );
}

function FanView({ step }: SceneViewProps) {
  const walks = useMemo(() => {
    const rand = seeded(2303);
    return Array.from({ length: 40 }, () => walk(100, rand));
  }, []);
  const count = step === 0 ? 1 : 40;
  return (
    <Plot
      label="40 блужданий и коридор ±√k"
      xMin={0}
      xMax={100}
      yMin={-30}
      yMax={30}
      xTicks={[0, 25, 50, 75, 100]}
      yTicks={[-20, -10, 0, 10, 20]}
      band={step >= 2 ? { lower: (x) => -Math.sqrt(x), upper: (x) => Math.sqrt(x) } : undefined}
      hLines={[{ y: 0, tone: 'muted' }]}
      lines={walks.slice(0, count).map((points) => ({ points, tone: 'accent' as const, width: 1.5, opacity: count === 1 ? 1 : 0.45 }))}
      height={320}
      xLabel="шаг k"
    />
  );
}

function SqrtView() {
  const ks = [1, 4, 16, 100, 400, 10000];
  return (
    <table className="c-x-table">
      <tbody>
        <tr>
          <th>шагов k</th>
          {ks.map((k) => (
            <td key={k}>{k.toLocaleString('ru-RU')}</td>
          ))}
        </tr>
        <tr>
          <th>типичный уход √k</th>
          {ks.map((k) => (
            <td key={k} className="is-hot">
              {Math.sqrt(k)}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

function DiffusionView() {
  const motion = useStageMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d')!;
    const N = 400;
    const xs = new Float32Array(N);
    const ys = new Float32Array(N);
    let t = 0;
    let raf = 0;
    const draw = () => {
      g.fillStyle = '#0d0d12';
      g.fillRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const s = 3;
      g.strokeStyle = '#ff4fc8';
      g.setLineDash([6, 6]);
      g.lineWidth = 2;
      g.beginPath();
      g.arc(cx, cy, Math.sqrt(t) * s * 1.41, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = '#8290ff';
      for (let i = 0; i < N; i += 1) g.fillRect(cx + xs[i] * s - 2, cy + ys[i] * s - 2, 4, 4);
      g.fillStyle = '#ffd6f2';
      g.font = '600 18px Consolas, monospace';
      g.fillText(`t = ${t}   радиус ∝ √t`, 16, 28);
    };
    const tick = () => {
      for (let i = 0; i < N; i += 1) {
        xs[i] += Math.random() < 0.5 ? 1 : -1;
        ys[i] += Math.random() < 0.5 ? 1 : -1;
      }
      t += 1;
      draw();
      if (t < 900) raf = requestAnimationFrame(tick);
    };
    if (motion) raf = requestAnimationFrame(tick);
    else {
      for (let k = 0; k < 400; k += 1) {
        for (let i = 0; i < N; i += 1) {
          xs[i] += Math.random() < 0.5 ? 1 : -1;
          ys[i] += Math.random() < 0.5 ? 1 : -1;
        }
        t += 1;
      }
      draw();
    }
    return () => cancelAnimationFrame(raf);
  }, [run, motion]);
  return (
    <div className="c-x-stack">
      <canvas ref={ref} width={760} height={420} className="c-x-canvas" aria-label="400 частиц расплываются из центра" />
      <div className="c-actions">
        <button type="button" className="c-btn c-btn--small c-btn--ghost" onClick={() => setRun((v) => v + 1)}>
          Заново
        </button>
      </div>
    </div>
  );
}

const SCENES_23: SceneDef[] = [
  {
    id: 'cover',
    title: 'Блуждание',
    layout: 'cover',
    beats: [
      <CoverTitle compact main="Случайное" accent="блуждание" lead="Шаг вправо, шаг влево — и частица уходит всё дальше. Но как далеко?" />,
      <>Вопрос залу: 100 шагов по честной монете. Где обычно оказывается частица?</>,
    ],
    View: ({ step }) => <Cover step={step} still={cover23} video={cover23v} poll={{ question: '100 шагов. Где частица?', options: ['около 0', 'около ±10', 'около ±50'] }} />,
  },
  {
    id: 'one',
    title: 'Шаг ±1',
    beats: [
      <>Частица стоит в нуле. Орёл — шаг +1, решка — шаг −1.</>,
      <>
        Положение после k шагов <Num>Sₖ</Num> — сумма всех шагов. Так моделируют молекулу, цену акции, счёт в игре.
      </>,
    ],
    View: OneWalkView,
  },
  {
    id: 'galton',
    title: 'Это доска Гальтона',
    beats: [
      <>
        Если X — шагов вправо, то влево k − X, и <Num>S = 2X − k</Num>. X ~ B(k, p) — то самое биномиальное.
      </>,
    ],
    notes: <p>Блуждание — это доска Гальтона, у которой номер ячейки пересчитан в положение.</p>,
    View: GaltonLinkView,
  },
  {
    id: 'fan',
    title: 'Коридор √k',
    beats: [
      <>Одно блуждание — непредсказуемо.</>,
      <>
        Сорок блужданий: в среднем частица стоит на месте, <Num>E(Sₖ) = 0</Num>, но веер расширяется.
      </>,
      <>
        <Num>D(Sₖ) = k</Num>, типичный уход <Num>σ = √k</Num> — малиновый коридор.
      </>,
    ],
    View: FanView,
  },
  {
    id: 'sqrt',
    title: 'Закон √k',
    beats: [
      <>За 100 шагов — уход около 10, за 10 000 — около 100.</>,
      <>Вдвое дальше — вчетверо больше шагов.</>,
    ],
    View: SqrtView,
  },
  {
    id: 'diffusion',
    title: 'Диффузия',
    beats: [
      <>
        400 частиц блуждают по плоскости. Облако расплывается на расстояние, пропорциональное <Num>√t</Num>.
      </>,
      <>Так ведут себя чернила в воде и запах в комнате: вдвое дальше — вчетверо дольше.</>,
    ],
    View: DiffusionView,
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Модель">Sₖ — сумма k шагов ±1; S = 2X − k, X ~ B(k, p)</Card>,
      <Card title="Центр">
        <Num>E(Sₖ) = k(2p − 1)</Num>, при честной монете — 0
      </Card>,
      <Card title="Разброс">
        <Num>D(Sₖ) = k</Num>, типичный уход <Num>√k</Num> — растёт без предела
      </Card>,
    ],
    View: () => <SummaryArt src={artWalk} alt="Траектория блуждания из стеклянных и хромовых шариков" />,
  },
];

export const Lecture23Stage = stageOf(SCENES_23, 'Урок «Случайное блуждание» в сценах');

/* =====================================================================
   2.4 Переход к нормальному
   ===================================================================== */

function CurveView({ step }: SceneViewProps) {
  const motion = useStageMotion();
  const target = step === 0 ? 6 : step === 1 ? 30 : 100;
  const m = Math.round(useTween(target, motion, 900));
  const probs = binomial(m, 0.5);
  const sigma = Math.sqrt(m * 0.25);
  return (
    <div className="c-x-stack">
      <DistSvg probs={probs} curve={(x) => normalPdf(x, m / 2, sigma)} label={`B(${m}; 0,5) и колокол`} height={300} />
      <p className="c-s-readout">
        m = <b>{m}</b> · μ = mp = <b>{f(m / 2)}</b> · σ = √(mp(1 − p)) = <b>{f(r2(sigma))}</b>
      </p>
    </div>
  );
}

function AreaView({ step }: SceneViewProps) {
  const m = 100;
  const [a, setA] = useState(45);
  const [b, setB] = useState(55);
  const probs = binomial(m, 0.5);
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const exact = probs.slice(lo, hi + 1).reduce((s, q) => s + q, 0);
  const approx = normalCdf((hi + 0.5 - 50) / 5) - normalCdf((lo - 0.5 - 50) / 5);
  return (
    <div className="c-x-stack">
      <DistSvg probs={probs.slice(25, 76)} from={25} curve={(x) => normalPdf(x, 50, 5)} shade={{ from: lo, to: hi }} label={`P(${lo} ≤ X ≤ ${hi})`} height={280} labelEvery={5} />
      {step >= 1 ? (
        <div className="c-x-cards">
          <StageSlider label="от a" value={a} min={30} max={70} onChange={setA} />
          <StageSlider label="до b" value={b} min={30} max={70} onChange={setB} />
        </div>
      ) : null}
      <p className="c-s-readout">
        Сумма столбиков: <b>{f(r3(exact))}</b> · площадь под кривой: <b>{f(r3(approx))}</b>
      </p>
    </div>
  );
}

function RuleView({ step }: SceneViewProps) {
  const probs = binomial(100, 0.5);
  const k = Math.min(3, step + 1);
  const share = probs.slice(50 - 5 * k, 50 + 5 * k + 1).reduce((s, q) => s + q, 0);
  return (
    <DistSvg
      probs={probs.slice(30, 71)}
      from={30}
      curve={(x) => normalPdf(x, 50, 5)}
      shade={{ from: 50 - 5 * k, to: 50 + 5 * k, label: `μ ± ${k}σ: ${formatShare(share)}` }}
      label={`Доля в μ ± ${k}σ`}
      height={320}
      labelEvery={5}
    />
  );
}

function ZView() {
  const [x, setX] = useState(58);
  const z = (x - 50) / 5;
  const curve = Array.from({ length: 121 }, (_, i) => {
    const v = 30 + (i * 40) / 120;
    return [v, normalPdf(v, 50, 5)] as const;
  });
  return (
    <div className="c-x-stack">
      <Plot
        label={`z = ${f(z)}`}
        xMin={30}
        xMax={70}
        yMin={0}
        yMax={0.09}
        xTicks={[35, 40, 45, 50, 55, 60, 65]}
        lines={[{ points: curve, tone: 'theory', width: 3 }]}
        dots={[{ x, y: normalPdf(x, 50, 5), tone: 'accent', label: `z = ${f(z)}` }]}
        height={270}
      />
      <StageSlider label="Значение x" value={x} min={32} max={68} onChange={setX} />
      <p className="c-s-readout">
        z = (x − μ) / σ = ({x} − 50) / 5 = <b>{f(z)}</b> — «сколько сигм от центра»
      </p>
    </div>
  );
}

function BadView({ step }: SceneViewProps) {
  const [p, setP] = useState(0.05);
  const m = 10;
  const probs = binomial(m, p);
  const v = m * p * (1 - p);
  return (
    <div className="c-x-stack">
      <DistSvg probs={probs} curve={(x) => normalPdf(x, m * p, Math.sqrt(v))} label={`B(10; ${f(p)})`} height={270} labelEvery={1} />
      {step >= 1 ? <StageSlider label="p" value={p} min={0.05} max={0.5} step={0.05} onChange={setP} /> : null}
      <p className={'c-s-readout' + (v > 9 ? ' is-ok' : '')}>
        mp(1 − p) = <b>{f(r2(v))}</b> {v > 9 ? '> 9 — приближение годится' : '< 9 — колокол врёт: распределение перекошено и обрезано краем'}
      </p>
    </div>
  );
}

const SCENES_24: SceneDef[] = [
  {
    id: 'cover',
    title: 'Колокол',
    layout: 'cover',
    beats: [
      <CoverTitle compact main="Переход" accent="к нормальному" lead="Когда уровней много, столбики сливаются в гладкий колокол Гаусса — и считать становится просто." />,
      <>Вопрос залу: доска из 100 уровней. В какие ячейки упадут 95 % шариков?</>,
    ],
    View: ({ step }) => <Cover step={step} still={cover24} video={cover24v} poll={{ question: '100 уровней. Куда 95 % шариков?', options: ['40–60', '45–55', '30–70'] }} />,
  },
  {
    id: 'curve',
    title: 'Столбики → кривая',
    beats: [
      <>6 уровней — грубые ступеньки.</>,
      <>30 уровней — силуэт сглаживается.</>,
      <>
        100 уровней — столбики лежат на кривой <b>N(μ, σ²)</b> с μ = mp и σ = √(mp(1 − p)).
      </>,
    ],
    View: CurveView,
  },
  {
    id: 'area',
    title: 'Площадь',
    beats: [
      <>
        <b>Интегральная теорема Муавра — Лапласа:</b> P(a ≤ X ≤ b) ≈ площадь под кривой от a до b.
      </>,
      <>Двигайте границы: сумма десятков столбиков и площадь почти совпадают.</>,
    ],
    View: AreaView,
  },
  {
    id: 'rule',
    title: '68–95–99,7',
    beats: [
      <>
        В μ ± σ — около <Num>68 %</Num>…
      </>,
      <>
        …в μ ± 2σ — около <Num>95 %</Num> (ячейки 40–60)…
      </>,
      <>
        …в μ ± 3σ — почти все, <Num>99,7 %</Num>. Это ответ на вопрос из начала.
      </>,
    ],
    View: RuleView,
  },
  {
    id: 'z',
    title: 'z-оценка',
    beats: [<>Любое нормальное сводится к одному: <Num>z = (x − μ) / σ</Num> — сколько сигм от центра.</>],
    View: ZView,
  },
  {
    id: 'bad',
    title: 'Когда плохо',
    beats: [
      <>При p близком к 0 колокол перекошен и обрезан краем.</>,
      <>
        Правило: приближением пользуются, когда <Num>mp(1 − p) &gt; 9</Num>.
      </>,
    ],
    View: BadView,
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Муавр — Лаплас">
        B(m, p) ≈ N(mp, mp(1 − p)) при <Num>mp(1 − p) &gt; 9</Num>
      </Card>,
      <Card title="Площадь">Вероятность интервала — площадь под колоколом</Card>,
      <Card title="Правило">μ ± σ ≈ 68 %, ± 2σ ≈ 95 %, ± 3σ ≈ 99,7 %</Card>,
    ],
    View: () => <SummaryArt src={artNormal} alt="Хромовые столбики и стеклянная кривая Гаусса" />,
  },
];

export const Lecture24Stage = stageOf(SCENES_24, 'Урок «Переход к нормальному» в сценах');
