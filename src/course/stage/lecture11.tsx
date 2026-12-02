/** Лекция 1.1 «Выборка и частоты» в виде сцен: показываем, а не пересказываем. */
import { createContext, type CSSProperties, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { formatShare, formatStatistic as f, plural } from '../../lib/format';
import { counts } from '../lectures/lectureMath';
import { Card, Cover, CoverTitle, Num, SummaryArt, useSize } from './kit';
import chaosVideo from '../art/lecture-chaos.webm';
import chaosStill from '../art/lecture-chaos.webp';
import orderStill from '../art/lecture-order.webp';
import { DieThrow3D } from './DieThrow3D';
import { type LectureStageProps, type SceneDef, type SceneViewProps, Stage, useStageMotion } from './Stage';

/** Пример из конспекта: если в сцене 2 ничего не бросали, дальше работаем с ним. */
const EXAMPLE = [3, 5, 1, 6, 3, 2, 3, 5, 4, 6, 3, 2];
const FACES = [1, 2, 3, 4, 5, 6];
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n: number) => String(n).split('').map((d) => SUB[Number(d)]).join('');
const rollDie = () => 1 + Math.floor(Math.random() * 6);
const r2 = (v: number) => Math.round(v * 100) / 100;

interface SampleState {
  rolls: number[];
  setRolls: (update: (prev: number[]) => number[]) => void;
  /** Выборка для сцен 3–6: свои броски или пример. */
  sample: number[];
  own: boolean;
}
const SampleContext = createContext<SampleState | null>(null);
const useSample = () => useContext(SampleContext)!;

/* ---------- 1. Заставка ---------- */

const CoverView = ({ step }: SceneViewProps) => (
  <Cover step={step} still={chaosStill} video={chaosVideo} poll={{ question: '600 бросков. Сколько шестёрок?', options: ['≈ 50', '≈ 100', '≈ 300', 'не угадать'] }} />
);

/* ---------- 2. Наблюдение и выборка ---------- */

function ObserveView({ step }: SceneViewProps) {
  const { rolls, setRolls } = useSample();
  const motion = useStageMotion();
  const [throwId, setThrowId] = useState(0);
  const [next, setNext] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const throwOne = () => {
    setNext(rollDie());
    setBusy(true);
    setThrowId((id) => id + 1);
  };
  const landed = () => {
    setBusy(false);
    if (next !== null) setRolls((prev) => [...prev, next]);
  };
  const fill = () => setRolls((prev) => [...prev, ...Array.from({ length: Math.max(0, 12 - prev.length) }, rollDie)]);

  return (
    <div className="c-s-observe">
      <DieThrow3D throwId={throwId} value={next} onLanded={landed} motion={motion} label="Стеклянный кубик на площадке" />
      <div className="c-s-observe-panel">
        <div className={'c-s-strip' + (step >= 2 ? ' c-s-strip--sample' : '')} aria-label="Записанные броски">
          {rolls.length === 0 ? <span className="c-s-strip-empty">Пока пусто — бросьте кубик</span> : null}
          {rolls.map((v, i) => (
            <span key={i} className="c-s-chip c-s-chip--pop" style={{ '--i': i % 12 } as CSSProperties}>
              {v}
              {step >= 1 ? <sub>x{sub(i + 1)}</sub> : null}
            </span>
          ))}
          {step >= 2 && rolls.length ? (
            <span className="c-s-strip-n">
              N = <b>{rolls.length}</b>
            </span>
          ) : null}
        </div>
        <div className="c-actions">
          <button type="button" className="c-btn c-btn--small" onClick={throwOne} disabled={busy}>
            Бросить кубик
          </button>
          <button type="button" className="c-btn c-btn--small c-btn--ghost" onClick={fill} disabled={busy || rolls.length >= 12}>
            Добросить до 12
          </button>
          <button type="button" className="c-btn c-btn--small c-btn--ghost" onClick={() => setRolls(() => [])} disabled={busy || !rolls.length}>
            Сначала
          </button>
        </div>
      </div>
    </div>
  );
}

function SampleNote() {
  const { rolls } = useSample();
  return rolls.length ? (
    <>
      Ваша выборка: N = <Num>{rolls.length}</Num>. С ней и пойдём дальше.
    </>
  ) : (
    <>Если не бросали — дальше возьмём пример из 12 бросков.</>
  );
}

/* ---------- 3. Группировка: фишки разбегаются по колонкам ---------- */

function GroupView({ step }: SceneViewProps) {
  const { sample } = useSample();
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const n = counts(sample, 1, 6);
  const N = sample.length;
  const top = Math.max(1, ...n);
  const gap = 6;
  const labelH = 44;
  const colW = w / 6;
  const chip = Math.max(12, Math.min(46, colW * 0.62, (h - labelH * 2) / top - gap));
  const perRow = Math.max(1, Math.floor((w - 16) / (chip + gap)));
  const rows = Math.ceil(N / perRow);
  const rowStart = (h - rows * (chip + gap)) / 2 - labelH / 2;
  const seen = new Map<number, number>();
  const base = h - labelH;

  return (
    <div ref={ref} className="c-s-board" role="img" aria-label={`Выборка из ${N} бросков, сгруппированная по значениям`}>
      {sample.map((v, i) => {
        const level = seen.get(v) ?? 0;
        seen.set(v, level + 1);
        const rowX = 8 + (i % perRow) * (chip + gap) + (w - 16 - Math.min(N, perRow) * (chip + gap)) / 2;
        const rowY = rowStart + Math.floor(i / perRow) * (chip + gap);
        const colX = (v - 0.5) * colW - chip / 2;
        const colY = base - (level + 1) * (chip + gap);
        const [x, y] = step >= 1 ? [colX, colY] : [rowX, rowY];
        return (
          <span
            key={i}
            className="c-s-chip c-s-chip--abs"
            style={{ width: chip, height: chip, fontSize: chip * 0.46, transform: `translate(${x}px, ${y}px)`, '--i': i } as CSSProperties}
          >
            {v}
          </span>
        );
      })}
      <div className={'c-s-cols' + (step >= 1 ? ' is-on' : '')} aria-hidden="true">
        {FACES.map((k) => (
          <span key={k} className="c-s-col-label" style={{ left: (k - 0.5) * colW, top: base + 8 }}>
            {k}
          </span>
        ))}
        <span className="c-s-col-axis" style={{ top: base }} />
      </div>
      {step >= 2
        ? FACES.map((k) => (
            <span key={k} className="c-s-count" style={{ left: (k - 0.5) * colW, top: base - n[k - 1] * (chip + gap) - 34, '--i': k } as CSSProperties}>
              n{sub(k)} = {n[k - 1]}
            </span>
          ))
        : null}
    </div>
  );
}

function SumLine() {
  const { sample } = useSample();
  const n = counts(sample, 1, 6);
  return (
    <>
      Каждое наблюдение посчитано ровно раз: <Num>{n.join(' + ')} = {sample.length}</Num>
    </>
  );
}

function TopValue() {
  const { sample } = useSample();
  const n = counts(sample, 1, 6);
  const top = Math.max(...n);
  const k = n.indexOf(top) + 1;
  return (
    <>
      <b>Абсолютная частота</b> nₖ — сколько раз выпало k. Чаще всего у нас выпадало <Num>{k}</Num>: n{sub(k)} = <Num>{top}</Num>.
    </>
  );
}

/* ---------- 4. Доли: та же картинка, другая шкала ---------- */

const SEG_TONES = ['#4a5cff', '#6878ff', '#8290ff', '#a3adff', '#c4caff', '#e3e6ff'];

function ShareView({ step }: SceneViewProps) {
  const { sample } = useSample();
  const n = counts(sample, 1, 6);
  const N = sample.length;
  const top = Math.max(1, ...n);
  const relative = step >= 1;
  const ticks = Array.from({ length: top + 1 }, (_, i) => i).filter((t) => top <= 6 || t % Math.ceil(top / 6) === 0);
  return (
    <div className="c-s-share">
      <div className="c-s-hist" role="img" aria-label="Гистограмма частот">
        <div className="c-s-hist-axis" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} style={{ bottom: `${(t / top) * 100}%` }}>
              <i className={relative ? 'is-off' : ''}>{t}</i>
              <i className={relative ? '' : 'is-off'}>{f(r2(t / N))}</i>
            </span>
          ))}
        </div>
        {n.map((c, i) => (
          <div key={i} className="c-s-hist-col">
            <span className="c-s-hist-bar" style={{ height: `${(c / top) * 100}%` }}>
              <span className="c-s-hist-num">
                <i className={relative ? 'is-off' : ''}>{c}</i>
                <i className={relative ? '' : 'is-off'}>
                  {c}/{N}
                </i>
              </span>
            </span>
            <span className="c-s-hist-label">{i + 1}</span>
          </div>
        ))}
      </div>
      <div className={'c-s-stack' + (step >= 2 ? ' is-on' : '')} aria-hidden={step < 2}>
        {n.map((c, i) =>
          c ? (
            <span key={i} style={{ flexGrow: c, background: SEG_TONES[i], '--i': i } as CSSProperties} title={`w${sub(i + 1)} = ${formatShare(c / N)}`}>
              {c / N >= 0.08 ? i + 1 : ''}
            </span>
          ) : null,
        )}
        <b className="c-s-stack-total">= 1 = 100 %</b>
      </div>
    </div>
  );
}

/* ---------- 5. Ловушка: разные объёмы ---------- */

const CLASSES = [
  { name: 'Класс А', size: 20, fives: 10, cols: 5 },
  { name: 'Класс Б', size: 40, fives: 12, cols: 8 },
];

function TrapView({ step }: SceneViewProps) {
  return (
    <div className="c-s-trap">
      {CLASSES.map((cls) => (
        <div key={cls.name} className="c-s-class">
          <p className="c-s-class-name">{cls.name}</p>
          <div className="c-s-dots" style={{ gridTemplateColumns: `repeat(${cls.cols}, 1fr)` }} role="img" aria-label={`${cls.fives} пятёрок из ${cls.size}`}>
            {Array.from({ length: cls.size }, (_, i) => {
              const five = i < cls.fives;
              return <span key={i} className={'c-s-dot' + (five ? ' is-five' : step >= 1 ? ' is-other' : '')} style={{ '--i': i } as CSSProperties} />;
            })}
          </div>
          <p className="c-s-class-stat">
            <Num>{cls.fives}</Num> пятёрок{step >= 1 ? <> из <Num>{cls.size}</Num></> : null}
          </p>
          <div className={'c-s-meter' + (step >= 2 ? ' is-on' : '')} aria-hidden={step < 2}>
            <span style={{ width: step >= 2 ? `${(cls.fives / cls.size) * 100}%` : 0 }} />
            <b>{Math.round((cls.fives / cls.size) * 100)} %</b>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- 6. Таблица превращается в гистограмму ---------- */

function MorphView({ step }: SceneViewProps) {
  const { sample } = useSample();
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const n = counts(sample, 1, 6);
  const N = sample.length;
  const top = Math.max(1, ...n);
  const hist = step >= 2;
  // Таблица: строки сверху вниз. Гистограмма: колонки слева направо.
  const rowH = Math.min(54, (h - 48) / 7);
  const barX = 150;
  const colW = w / 6;
  const base = h - 40;
  const maxBarH = base - 56;
  return (
    <div ref={ref} className={'c-s-morph' + (hist ? ' is-hist' : '')} role="img" aria-label={hist ? 'Гистограмма частот' : 'Таблица частот'}>
      <span className="c-s-morph-head" style={{ top: 0, left: 0 }}>
        k
      </span>
      <span className="c-s-morph-head" style={{ top: 0, left: 56 }}>
        nₖ
      </span>
      {n.map((c, i) => {
        const delay = { '--i': i } as CSSProperties;
        const label: CSSProperties = hist ? { left: (i + 0.5) * colW - 20, top: base + 8 } : { left: 0, top: (i + 1) * rowH + 8 };
        const num: CSSProperties = hist ? { left: (i + 0.5) * colW - 20, top: base - (c / top) * maxBarH - 34 } : { left: 56, top: (i + 1) * rowH + 8 };
        const bar: CSSProperties = hist
          ? { left: (i + 0.5) * colW - colW * 0.32, top: base - (c / top) * maxBarH, width: colW * 0.64, height: (c / top) * maxBarH }
          : { left: barX, top: (i + 1) * rowH + 10, width: step >= 1 ? (c / top) * (w - barX - 24) : 0, height: rowH - 20 };
        return (
          <div key={i}>
            <span className="c-s-morph-cell c-s-morph-k" style={{ ...label, ...delay }}>
              {i + 1}
            </span>
            <span className="c-s-morph-cell" style={{ ...num, ...delay }}>
              {c}
            </span>
            <span className="c-s-morph-bar" style={{ ...bar, ...delay }} />
          </div>
        );
      })}
      <span className="c-s-morph-sum" style={hist ? { left: 0, top: 0, opacity: 0 } : { left: 0, top: 7 * rowH + 8 }}>
        Σ = {N}
      </span>
      <span className="c-s-morph-axis" style={{ top: base, opacity: hist ? 1 : 0 }} />
    </div>
  );
}

/* ---------- 7. Интервалы ---------- */

/** Рост 60 студентов, см: нормальное распределение 168 ± 8, одна цифра после запятой. Генератор с зерном — у всех одинаково. */
const HEIGHTS = (() => {
  let seed = 20261201;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  return Array.from({ length: 60 }, () => {
    const g = Math.sqrt(-2 * Math.log(rand() + 1e-12)) * Math.cos(2 * Math.PI * rand());
    return Math.round((168 + 8 * g) * 10) / 10;
  });
})();
const H_MIN = 144;
const H_MAX = 194;

function BinsView({ step }: SceneViewProps) {
  const [bins, setBins] = useState(5);
  const sqrtN = Math.round(Math.sqrt(HEIGHTS.length));
  useEffect(() => {
    if (step === 2) setBins(sqrtN);
  }, [step, sqrtN]);
  const W = 640;
  const H = 320;
  const pad = 20;
  const x = (v: number) => pad + ((v - H_MIN) / (H_MAX - H_MIN)) * (W - 2 * pad);
  const width = (H_MAX - H_MIN) / bins;
  const hist = Array.from({ length: bins }, (_, i) => HEIGHTS.filter((v) => v >= H_MIN + i * width && v < H_MIN + (i + 1) * width).length);
  const top = Math.max(1, ...hist);
  const stripY = 40;
  const base = H - 28;
  const histTop = 92;
  const verdict = bins >= 20 ? 'Расчёска: случайные пики и дыры, формы не видно' : bins <= 3 ? 'Слишком широко: всё слилось, деталей нет' : bins === sqrtN ? `≈ √N = √${HEIGHTS.length} ≈ ${sqrtN}: видна форма` : 'Видна форма: горб в середине, хвосты по краям';
  return (
    <div className="c-s-bins">
      <svg viewBox={`0 0 ${W} ${H}`} className="c-s-bins-svg" role="img" aria-label={`Рост 60 студентов: ${bins} интервалов`}>
        <line x1={pad} x2={W - pad} y1={stripY} y2={stripY} className="c-s-axis" />
        {HEIGHTS.map((v, i) => (
          <circle key={i} cx={x(v)} cy={stripY - 8} r={5} className="c-s-rain" style={{ '--i': i } as CSSProperties} />
        ))}
        {step >= 1
          ? hist.map((c, i) => {
              const x0 = x(H_MIN + i * width);
              const x1 = x(H_MIN + (i + 1) * width);
              const hgt = (c / top) * (base - histTop);
              return (
                <g key={`${bins}-${i}`}>
                  <line x1={x0} x2={x0} y1={stripY - 18} y2={base} className="c-s-edge" />
                  <rect x={x0 + 1} y={base - hgt} width={Math.max(0, x1 - x0 - 2)} height={hgt} rx={Math.min(4, (x1 - x0) / 4)} className="c-s-bin" style={{ '--i': i } as CSSProperties} />
                  {bins <= 16 && c ? (
                    <text x={(x0 + x1) / 2} y={base - hgt - 6} className="c-s-bin-num">
                      {c}
                    </text>
                  ) : null}
                </g>
              );
            })
          : null}
        <line x1={pad} x2={W - pad} y1={base} y2={base} className="c-s-axis" />
        {[150, 160, 170, 180, 190].map((t) => (
          <text key={t} x={x(t)} y={H - 8} className="c-s-tick">
            {t}
          </text>
        ))}
      </svg>
      {step >= 1 ? (
        <div className="c-s-bins-controls">
          <label className="c-range c-range--demo">
            <span>
              Интервалов <output>{bins}</output> · ширина <output>{f(Math.round(width * 10) / 10)} см</output>
            </span>
            <input type="range" min={2} max={40} value={bins} onChange={(e) => setBins(Number(e.target.value))} />
          </label>
          <div className="c-actions">
            {[
              { k: 40, label: 'Узко' },
              { k: sqrtN, label: `√N ≈ ${sqrtN}` },
              { k: 3, label: 'Широко' },
            ].map((p) => (
              <button key={p.label} type="button" className="c-toggle" aria-pressed={bins === p.k} onClick={() => setBins(p.k)}>
                {p.label}
              </button>
            ))}
          </div>
          <p className="c-s-verdict" role="status">
            {verdict}
          </p>
        </div>
      ) : null}
    </div>
  );
}

/* ---------- 8. Больше данных ---------- */

const TARGETS = [12, 600, 6000];

function MoreView({ step }: SceneViewProps) {
  const motion = useStageMotion();
  const [tally, setTally] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const [runId, setRunId] = useState(0);
  const target = TARGETS[Math.min(step, TARGETS.length - 1)];
  const N = tally.reduce((s, c) => s + c, 0);
  const lastRun = useRef(runId);

  useEffect(() => {
    // Добрасываем до нужного N за ~1,4 с; при шаге назад или «Ещё раз» начинаем с нуля.
    const restart = lastRun.current !== runId || N > target;
    lastRun.current = runId;
    let current = restart ? [0, 0, 0, 0, 0, 0] : [...tally];
    let have = current.reduce((s, c) => s + c, 0);
    if (have === target) return;
    const duration = !motion ? 1 : target <= 12 ? 900 : 1400;
    const start = performance.now();
    const from = have;
    let raf = 0;
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / duration);
      const want = Math.round(from + (target - from) * (1 - (1 - t) ** 2));
      if (want > have) {
        current = [...current];
        for (; have < want; have += 1) current[rollDie() - 1] += 1;
        setTally(current);
      }
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    if (have === 0) setTally(current);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, runId]); // eslint-disable-line react-hooks/exhaustive-deps

  const shares = tally.map((c) => (N ? c / N : 0));
  const yMax = 0.4;
  const worst = N ? Math.max(...shares.map((s) => Math.abs(s - 1 / 6))) : 0;
  return (
    <div className="c-s-more">
      <div className="c-s-more-head">
        <span className="c-s-more-n">
          N = <b>{N.toLocaleString('ru-RU')}</b>
        </span>
        <span>
          шестёрок: <b>{tally[5].toLocaleString('ru-RU')}</b>
        </span>
        <span>
          самое большое отклонение от 1/6: <b>{f(r2(worst))}</b>
        </span>
        <span className="c-s-legend">вероятность 1/6 ≈ 0,17</span>
      </div>
      <div className="c-s-hist c-s-hist--theory" role="img" aria-label={`Доли граней после ${N} бросков`}>
        {/* Столбики занимают высоту блока без отступов 32 px сверху и снизу. */}
        <span className="c-s-theory" style={{ bottom: `calc(32px + (100% - 64px) * ${1 / 6 / yMax})` }} />
        {shares.map((s, i) => (
          <div key={i} className="c-s-hist-col">
            <span className="c-s-hist-bar c-s-hist-bar--fast" style={{ height: `${(Math.min(s, yMax) / yMax) * 100}%` }}>
              <span className="c-s-hist-num">{f(r2(s))}</span>
            </span>
            <span className="c-s-hist-label">{i + 1}</span>
          </div>
        ))}
      </div>
      <div className="c-actions">
        <button type="button" className="c-btn c-btn--small c-btn--ghost" onClick={() => setRunId((id) => id + 1)}>
          Ещё раз {target} {plural(target, 'бросок', 'броска', 'бросков')}
        </button>
      </div>
    </div>
  );
}

/* ---------- 9. Итог ---------- */

const SummaryView = () => <SummaryArt src={orderStill} alt="Шесть стеклянных столбиков почти одной высоты и малиновая планка 1/6" />;

/* ---------- Сценарий ---------- */

const SCENES: SceneDef[] = [
  {
    id: 'cover',
    title: 'Хаос',
    layout: 'cover',
    beats: [
      <>
        <CoverTitle main="Выборка" accent="и частоты" lead="Один бросок кубика непредсказуем. А сотня бросков — уже картина, которую можно описать." />
      </>,
      <>Вопрос залу: бросим кубик 600 раз. Сколько выпадет шестёрок?</>,
    ],
    notes: (
      <p>
        Соберите ответы поднятием рук и запишите на доске. Не подсказывайте: правильный ответ («около 100») аудитория увидит сама в сцене 8.
      </p>
    ),
    View: CoverView,
  },
  {
    id: 'observe',
    title: 'Выборка',
    beats: [
      <>
        Бросили кубик, записали число — это <b>наблюдение</b>.
      </>,
      <>
        Записываем каждое по порядку: x₁, x₂, x₃, …
      </>,
      <>
        Все записи вместе — <b>выборка</b>. Их число N — <b>объём выборки</b>. <SampleNote />
      </>,
    ],
    notes: (
      <p>
        Бросайте кубик вживую: пусть зал называет выпавшее число до того, как оно появится в ленте. 6–8 бросков достаточно, остальные — кнопкой
        «Добросить до 12». Дальше все сцены считают по этой выборке.
      </p>
    ),
    View: ObserveView,
  },
  {
    id: 'group',
    title: 'Группировка',
    beats: [
      <>Пока чисел мало, их можно прочитать. Сотню уже глазами не охватить.</>,
      <>
        <b>Сгруппируем</b>: каждое значение — в свою колонку.
      </>,
      <>
        <TopValue /> <SumLine />
      </>,
    ],
    notes: <p>Спросите до перехода: «Какое значение выпало чаще всего?» — по ленте ответить трудно, по колонкам — мгновенно.</p>,
    View: GroupView,
  },
  {
    id: 'share',
    title: 'Доли',
    beats: [
      <>Высота столбика — абсолютная частота nₖ.</>,
      <>
        Поделим каждую частоту на N — получим <b>относительную частоту</b> <Num>wₖ = nₖ / N</Num>. Форма не изменилась, поменялась только шкала.
      </>,
      <>
        Доли складываются в целое: <Num>Σ wₖ = 1</Num>, то есть 100 %.
      </>,
    ],
    notes: <p>Обратите внимание зала: столбики не шевельнулись — поменялись подписи и ось. Гистограммы частот и долей отличаются только масштабом.</p>,
    View: ShareView,
  },
  {
    id: 'trap',
    title: 'Ловушка',
    beats: [
      <>
        «В классе Б пятёрок больше: <Num>12</Num> против <Num>10</Num>». Значит, Б учится лучше?
      </>,
      <>Но в классе Б вдвое больше учеников.</>,
      <>
        Сравниваем <b>доли</b>: в А пятёрок <Num>50 %</Num>, в Б — <Num>30 %</Num>. Выборки разного объёма сравнивают только по wₖ.
      </>,
    ],
    notes: <p>На шаге 1 спросите: «Кто согласен, что Б сильнее?» — большинство поднимет руки. Шаг 3 переворачивает вывод.</p>,
    View: TrapView,
  },
  {
    id: 'table',
    title: 'Таблица → гистограмма',
    beats: [
      <>
        <b>Таблица частот</b>: значение k и сколько раз оно встретилось. Порядок бросков потерян, всё остальное сохранено.
      </>,
      <>Нарисуем частоты полосками прямо в таблице…</>,
      <>
        …и повернём. Это <b>гистограмма</b>: где значений много, где мало, есть ли горб и хвосты.
      </>,
    ],
    notes: <p>Таблица и гистограмма — одна и та же информация. Гистограмма читается за секунду, таблица — точнее.</p>,
    View: MorphView,
  },
  {
    id: 'bins',
    title: 'Интервалы',
    beats: [
      <>
        Рост 60 студентов: значения почти не повторяются. Таблица «значение — частота» из одних единиц бесполезна.
      </>,
      <>
        Делим ось на <b>интервалы одной ширины</b> и считаем, сколько точек попало в каждый. Ширину выбираем мы.
      </>,
      <>
        Для первой прикидки — около <Num>√N</Num> интервалов: при N = 60 это около 8.
      </>,
    ],
    notes: (
      <p>
        Покажите «Узко» и «Широко»: обе картинки врут, каждая по-своему. Спросите, какая ширина «честная», — единого ответа нет, √N только
        стартовая точка.
      </p>
    ),
    View: BinsView,
  },
  {
    id: 'more',
    title: 'Больше данных',
    beats: [
      <>
        При N = 12 доли скачут: нажмите «Ещё раз» — картина каждый раз другая.
      </>,
      <>
        600 бросков: шестёрок около <Num>100</Num>. Это ответ на вопрос из начала.
      </>,
      <>
        6000 бросков: доли ложатся на линию <Num>1/6</Num>. Частоты стремятся к вероятностям — подробно об этом в курсе 3.
      </>,
    ],
    notes: <p>Вернитесь к ответам на доске из сцены 1. Нажмите «Ещё раз» при N = 12 несколько раз, а потом при N = 6000 — разница в устойчивости и есть главный вывод.</p>,
    View: MoreView,
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Выборка">
        x₁, …, x<sub>N</sub> — все наблюдения; N — объём
      </Card>,
      <Card title="Частота">
        nₖ — сколько раз встретилось k; <Num>Σ nₖ = N</Num>
      </Card>,
      <Card title="Доля">
        <Num>wₖ = nₖ / N</Num>; <Num>Σ wₖ = 1</Num>. Разные N — сравниваем доли
      </Card>,
      <Card title="Интервалы">
        Одной ширины, для начала ≈ √N штук
      </Card>,
    ],
    notes: <p>Дальше — шаг «Опыт»: доска Гальтона, где те же частоты набираются из тысяч шариков.</p>,
    View: SummaryView,
  },
];

export function Lecture11Stage({ tail = [], ...rest }: LectureStageProps) {
  const [rolls, setRollsState] = useState<number[]>([]);
  const value = useMemo<SampleState>(
    () => ({ rolls, setRolls: (update) => setRollsState(update), sample: rolls.length ? rolls : EXAMPLE, own: rolls.length > 0 }),
    [rolls],
  );
  return (
    <SampleContext.Provider value={value}>
      <Stage scenes={[...SCENES, ...tail]} label="Урок «Выборка и частоты» в сценах" {...rest} />
    </SampleContext.Provider>
  );
}
