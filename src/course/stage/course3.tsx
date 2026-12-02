/** Лекции курса 3 «Предельные теоремы» в виде сцен. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatShare, formatStatistic as f } from '../../lib/format';
import { binomial, moments, normalPdf, sumDistribution } from '../lectures/lectureMath';
import { Galton3D } from '../lectures/Galton3D';
import cover31v from '../art/cover-31.webm';
import cover31 from '../art/cover-31.webp';
import cover32v from '../art/cover-32.webm';
import cover32 from '../art/cover-32.webp';
import cover33v from '../art/cover-33.webm';
import cover33 from '../art/cover-33.webp';
import cover34v from '../art/cover-34.webm';
import cover34 from '../art/cover-34.webp';
import artChaos from '../art/lesson-chaos.webp';
import artClt from '../art/lesson-clt.webp';
import artLln from '../art/lesson-lln.webp';
import artNoise from '../art/lesson-noise.webp';
import { Bits, DistSvg, Plot } from './charts';
import { Card, Cover, CoverTitle, gauss, HistBars, Num, seeded, StageSlider, stageOf, SummaryArt, useTween } from './kit';
import { type SceneDef, type SceneViewProps, useStageMotion } from './Stage';

const r2 = (v: number) => Math.round(v * 100) / 100;
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/* =====================================================================
   3.1 Частота и вероятность
   ===================================================================== */

function SeriesView({ step }: SceneViewProps) {
  const [round, setRound] = useState(1);
  const rows = useMemo(() => {
    const rand = seeded(310 + round);
    return Array.from({ length: 8 }, () => Array.from({ length: 10 }, (): number => (rand() < 0.5 ? 1 : 0)));
  }, [round]);
  return (
    <div className="c-x-stack">
      {rows.map((row, i) => {
        const w = row.reduce((a, b) => a + b, 0) / 10;
        return (
          <div key={`${round}-${i}`} className="c-x-row">
            <span className="c-x-label">серия {i + 1}</span>
            <Bits values={row} render={(v) => (v ? 'О' : 'Р')} size={30} />
            {step >= 1 ? <span className="c-s-num">w = {f(w)}</span> : null}
          </div>
        );
      })}
      <div className="c-actions">
        <button type="button" className="c-btn c-btn--small c-btn--ghost" onClick={() => setRound((r) => r + 1)}>
          Ещё 8 серий
        </button>
      </div>
    </div>
  );
}

function GamblerView({ step }: SceneViewProps) {
  // Ищем в длинной серии все места после пяти орлов подряд и смотрим, что выпало дальше.
  const stats = useMemo(() => {
    const rand = seeded(3141);
    let streak = 0;
    let cases = 0;
    let heads = 0;
    for (let i = 0; i < 400000; i += 1) {
      const h = rand() < 0.5;
      if (streak >= 5) {
        cases += 1;
        if (h) heads += 1;
      }
      streak = h ? streak + 1 : 0;
    }
    return { cases, heads };
  }, []);
  return (
    <div className="c-x-stack">
      <div className="c-x-row">
        <Bits values={[1, 1, 1, 1, 1]} render={() => 'О'} size={56} />
        <span className="c-x-big">→ ?</span>
      </div>
      {step >= 1 ? (
        <p className="c-s-readout">
          В 400 000 бросках после пяти орлов подряд было {stats.cases.toLocaleString('ru-RU')} случаев. Следующий — орёл в <b>{formatShare(stats.heads / stats.cases)}</b>.
        </p>
      ) : null}
    </div>
  );
}

function LlnView({ step }: SceneViewProps) {
  const series = useMemo(() => {
    const rand = seeded(3100);
    return Array.from({ length: 6 }, () => {
      const pts: [number, number][] = [];
      let h = 0;
      for (let n = 1; n <= 10000; n += 1) {
        if (rand() < 0.5) h += 1;
        if (n < 30 || n % Math.ceil(n / 60) === 0) pts.push([n, h / n]);
      }
      return pts;
    });
  }, []);
  const count = step === 0 ? 1 : 6;
  return (
    <Plot
      label="Частота орлов в зависимости от числа бросков"
      logX
      xMin={1}
      xMax={10000}
      yMin={0}
      yMax={1}
      xTicks={[1, 10, 100, 1000, 10000]}
      yTicks={[0, 0.25, 0.5, 0.75, 1]}
      band={step >= 2 ? { lower: (n) => 0.5 - 2 * Math.sqrt(0.25 / n), upper: (n) => 0.5 + 2 * Math.sqrt(0.25 / n) } : undefined}
      hLines={[{ y: 0.5, label: 'p = 0,5', tone: 'theory' }]}
      lines={series.slice(0, count).map((points) => ({ points, tone: 'accent' as const, width: 2, opacity: count === 1 ? 1 : 0.7 }))}
      height={320}
      xLabel="n, бросков"
    />
  );
}

const NS = [10, 100, 1000, 10000, 100000];
function RateView() {
  const [i, setI] = useState(1);
  const n = NS[i];
  const s = Math.sqrt(0.25 / n);
  return (
    <div className="c-x-stack">
      <div className="c-x-cards">
        <div className="c-x-card">
          <b>n</b>
          <strong>{n.toLocaleString('ru-RU')}</strong>
        </div>
        <div className="c-x-card">
          <b>σ частоты</b>
          <strong>{f(r3(s))}</strong>
        </div>
        <div className="c-x-card">
          <b>95 % серий</b>
          <strong>
            {formatShare(Math.max(0, 0.5 - 2 * s))} – {formatShare(Math.min(1, 0.5 + 2 * s))}
          </strong>
        </div>
      </div>
      <StageSlider label="Бросков n" value={i} min={0} max={NS.length - 1} show={n.toLocaleString('ru-RU')} onChange={setI} />
    </div>
  );
}

function ChebView() {
  const [n, setN] = useState(100);
  const eps = 0.1;
  const bound = Math.min(1, 0.25 / (n * eps * eps));
  const probs = binomial(n, 0.5);
  const actual = probs.reduce((s, q, k) => (Math.abs(k / n - 0.5) >= eps - 1e-12 ? s + q : s), 0);
  return (
    <div className="c-x-stack">
      <HistBars values={[bound, actual]} labels={['гарантия Чебышёва', 'на самом деле']} highlight={[1]} max={1} format={(v) => f(r3(v))} height={260} label="P(|w − p| ≥ 0,1)" />
      <StageSlider label="Бросков n" value={n} min={10} max={400} step={10} onChange={setN} />
    </div>
  );
}

const SCENES_31: SceneDef[] = [
  {
    id: 'cover',
    title: 'Частота',
    layout: 'cover',
    beats: [
      <CoverTitle compact main="Частота" accent="и вероятность" lead="Частота у каждой серии своя, вероятность — одна. Как они связаны?" />,
      <>Вопрос залу: 10 бросков, 7 орлов. Монета нечестная?</>,
    ],
    notes: <p>Правильный ответ — «по 10 броскам не понять»: при честной монете 7 и больше орлов выпадает в 17 % серий.</p>,
    View: ({ step }) => <Cover step={step} still={cover31} video={cover31v} poll={{ question: '7 орлов из 10. Монета нечестная?', options: ['да', 'нет', 'не понять'] }} />,
  },
  {
    id: 'series',
    title: 'Частота случайна',
    beats: [
      <>Восемь серий по 10 бросков честной монеты.</>,
      <>
        Частота <Num>w = n_A / n</Num> у каждой серии своя: 0,3, 0,7, 0,5… А вероятность одна — <Num>p = 0,5</Num>.
      </>,
    ],
    View: SeriesView,
  },
  {
    id: 'gambler',
    title: 'Ошибка игрока',
    beats: [
      <>Пять орлов подряд. «Теперь точно решка»?</>,
      <>Нет: броски независимы. Частота выравнивается не потому, что монета «исправляет» прошлое, а потому, что новые броски разбавляют старые.</>,
    ],
    View: GamblerView,
  },
  {
    id: 'lln',
    title: 'Закон больших чисел',
    beats: [
      <>Одна серия: частота сначала скачет, потом успокаивается.</>,
      <>
        Шесть серий — все сходятся к p. <b>Теорема Бернулли:</b> вероятность отклонения больше любого ε стремится к нулю.
      </>,
      <>
        Коридор <Num>p ± 2√(p(1 − p)/n)</Num> сужается — в нём около 95 % серий.
      </>,
    ],
    View: LlnView,
  },
  {
    id: 'rate',
    title: '1/√n',
    beats: [
      <>
        Разброс частоты <Num>σ_w = √(p(1 − p) / n)</Num>. Для ±1 % нужно 10 000 бросков.
      </>,
    ],
    View: RateView,
  },
  {
    id: 'cheb',
    title: 'Чебышёв',
    beats: [
      <>
        <b>Неравенство Чебышёва</b>: <Num>P(|w − p| ≥ ε) ≤ p(1 − p) / (nε²)</Num> — без всяких колоколов.
      </>,
      <>Оценка грубая (сравните столбики), но верна всегда.</>,
    ],
    View: ChebView,
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Частота">Случайна; вероятность — нет</Card>,
      <Card title="ЗБЧ">С ростом n частота сходится к p; среднее — к μ</Card>,
      <Card title="Скорость">
        <Num>σ_w = √(p(1 − p)/n)</Num>: ×10 точнее — ×100 бросков
      </Card>,
    ],
    View: () => <SummaryArt src={artLln} alt="Стеклянная кривая частоты ложится на хромовую прямую p" />,
  },
];

export const Lecture31Stage = stageOf(SCENES_31, 'Урок «Частота и вероятность» в сценах');

/* =====================================================================
   3.2 Усреднение шума
   ===================================================================== */

function SignalView({ step }: SceneViewProps) {
  const pts = useMemo(() => {
    const rand = seeded(32);
    return Array.from({ length: 60 }, (_, i) => {
      const x = i / 59;
      return { x, y: Math.sin(x * Math.PI * 2) + 0.45 * gauss(rand) };
    });
  }, []);
  const truth = Array.from({ length: 121 }, (_, i) => [i / 120, Math.sin((i / 120) * Math.PI * 2)] as const);
  return (
    <Plot
      label="Истинный сигнал и измерения с шумом"
      xMin={0}
      xMax={1}
      yMin={-2.2}
      yMax={2.2}
      yTicks={[-2, -1, 0, 1, 2]}
      lines={step >= 1 ? [{ points: truth, tone: 'theory', width: 3 }] : []}
      dots={pts.map((p) => ({ x: p.x, y: p.y, tone: 'accent' as const, r: 5 }))}
      height={300}
    />
  );
}

/** Картинка-сигнал (кольцо и точка) с шумом σ = 0,6; среднее n кадров — шум σ/√n. */
function FramesView({ step }: SceneViewProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(1);
  useEffect(() => {
    setN(step === 0 ? 1 : step === 1 ? 16 : 64);
  }, [step]);
  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d')!;
    const W = 200;
    const H = 120;
    const img = g.createImageData(W, H);
    const rand = seeded(77);
    const sigma = 0.6 / Math.sqrt(n);
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const dx = x - 100;
        const dy = y - 60;
        const r = Math.sqrt(dx * dx + dy * dy);
        const signal = Math.abs(r - 38) < 6 || r < 8 ? 0.9 : 0.1;
        const v = Math.max(0, Math.min(1, signal + sigma * gauss(rand)));
        const i = (y * W + x) * 4;
        // От тёмно-синего фона сайта (#0d0d18) к светлому акценту (#c9ceff).
        img.data[i] = 13 + v * 188;
        img.data[i + 1] = 13 + v * 193;
        img.data[i + 2] = 24 + v * 231;
        img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }, [n]);
  return (
    <div className="c-x-stack">
      <canvas ref={ref} width={200} height={120} className="c-x-canvas" style={{ imageRendering: 'pixelated' }} aria-label={`Среднее ${n} кадров`} />
      <StageSlider label="Кадров в среднем n" value={n} min={1} max={64} onChange={setN} />
      <p className="c-s-readout">
        Шум одного кадра σ = 0,6 → среднее {n} кадров: σ / √n = <b>{f(r3(0.6 / Math.sqrt(n)))}</b>
      </p>
    </div>
  );
}

function LawView() {
  const curve = Array.from({ length: 64 }, (_, i) => [i + 1, 20 / Math.sqrt(i + 1)] as const);
  return (
    <Plot
      label="σ / √n при σ = 20"
      xMin={1}
      xMax={64}
      yMin={0}
      yMax={21}
      xTicks={[1, 4, 16, 36, 64]}
      yTicks={[0, 5, 10, 20]}
      lines={[{ points: curve, tone: 'accent', width: 3 }]}
      dots={[4, 16, 64].map((n) => ({ x: n, y: 20 / Math.sqrt(n), tone: 'theory' as const, label: f(20 / Math.sqrt(n)) }))}
      height={300}
      xLabel="кадров n"
    />
  );
}

function BiasView() {
  const pts = useMemo(() => {
    const rand = seeded(320);
    let sum = 0;
    return Array.from({ length: 1000 }, (_, i) => {
      sum += 70 + 0.2 + 0.5 * gauss(rand);
      return [i + 1, sum / (i + 1)] as const;
    }).filter((_, i) => i < 20 || i % 10 === 0);
  }, []);
  return (
    <Plot
      label="Среднее взвешиваний на весах с ошибкой +200 г"
      logX
      xMin={1}
      xMax={1000}
      yMin={69.4}
      yMax={71}
      xTicks={[1, 10, 100, 1000]}
      yTicks={[69.5, 70, 70.2, 70.5, 71]}
      hLines={[
        { y: 70, label: 'истинный вес 70 кг', tone: 'ok' },
        { y: 70.2, label: 'сходится сюда', tone: 'theory' },
      ]}
      lines={[{ points: pts, tone: 'accent', width: 2.5 }]}
      height={300}
      xLabel="взвешиваний"
    />
  );
}

const USES = [
  { title: 'Ночной режим', text: 'Телефон снимает десятки кадров и усредняет их' },
  { title: 'Астрономия', text: 'Часы выдержки копят свет далёких галактик' },
  { title: 'Медицина', text: 'ЭКГ и ЭЭГ усредняют много циклов, чтобы увидеть слабый сигнал' },
];

const SCENES_32: SceneDef[] = [
  {
    id: 'cover',
    title: 'Шум',
    layout: 'cover',
    beats: [
      <CoverTitle compact main="Усреднение" accent="шума" lead="Одно измерение промахивается. Среднее многих — почти нет. Насколько именно?" />,
      <>Вопрос залу: шум одного кадра 20. Сколько кадров нужно усреднить, чтобы шум стал 5?</>,
    ],
    notes: <p>Интуитивный ответ — 4. Правильный — 16: шум падает как √n, не как n.</p>,
    View: ({ step }) => <Cover step={step} still={cover32} video={cover32v} poll={{ question: 'Шум 20 → 5. Сколько кадров?', options: ['4', '16', '100'] }} />,
  },
  {
    id: 'signal',
    title: 'Сигнал + шум',
    beats: [<>Любое измерение — истинное значение плюс случайная ошибка.</>, <>Малиновая кривая — правда. Точки — то, что показывает прибор.</>],
    View: SignalView,
  },
  {
    id: 'frames',
    title: 'Усреднение',
    beats: [
      <>Один кадр — кольцо едва видно.</>,
      <>16 кадров: сигнал в каждом одинаков и остаётся, ошибки разных знаков гасят друг друга.</>,
      <>
        64 кадра — чисто. Шум среднего <Num>σ(x̄) = σ / √n</Num>.
      </>,
    ],
    View: FramesView,
  },
  {
    id: 'law',
    title: 'σ/√n',
    beats: [
      <>
        <Num>D(x̄) = nσ² / n² = σ² / n</Num>. Вдвое тише — вчетверо больше кадров: 4 → 10, 16 → 5, 64 → 2,5.
      </>,
    ],
    View: LawView,
  },
  {
    id: 'bias',
    title: 'Систематика',
    beats: [<>Весы всегда врут на +200 г. Среднее тысячи взвешиваний сходится… к 70,2 кг.</>, <>Усреднение убирает только случайный шум, не систематическую ошибку.</>],
    View: BiasView,
  },
  {
    id: 'uses',
    title: 'Где используют',
    beats: [<>Везде одна формула σ / √n.</>],
    View: () => (
      <div className="c-x-cards">
        {USES.map((u, i) => (
          <div key={u.title} className="c-x-card" style={{ ['--i' as string]: i }}>
            <b>{u.title}</b>
            <span>{u.text}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Модель">Измерение = сигнал + независимый шум с нулевым средним</Card>,
      <Card title="Закон">
        <Num>σ(x̄) = σ / √n</Num>
      </Card>,
      <Card title="Предел">Систематическую ошибку усреднение не лечит</Card>,
    ],
    View: () => <SummaryArt src={artNoise} alt="Стопка стеклянных кадров и чёткое хромовое кольцо" />,
  },
];

export const Lecture32Stage = stageOf(SCENES_32, 'Урок «Усреднение шума» в сценах');

/* =====================================================================
   3.3 Центральная предельная теорема
   ===================================================================== */

const DIE = [1, 1, 1, 1, 1, 1].map((v) => v / 6);
const BASES = [
  { name: 'Кубик', probs: DIE },
  { name: 'Перекошенный', probs: [0.6, 0.15, 0.1, 0.07, 0.05, 0.03] },
  { name: 'Двугорбый', probs: [0.45, 0.03, 0.02, 0.02, 0.03, 0.45] },
];

function DiceStepsView({ step }: SceneViewProps) {
  const n = [1, 2, 3, 10][Math.min(step, 3)];
  const probs = sumDistribution(DIE, n);
  const { mean, variance } = moments(probs, n);
  return (
    <div className="c-x-stack">
      <DistSvg probs={probs} from={n} curve={n > 1 ? (x) => normalPdf(x, mean, Math.sqrt(variance)) : undefined} label={`Сумма ${n} кубиков`} height={300} />
      <p className="c-s-readout">
        Кубиков: <b>{n}</b> · E = <b>{f(mean)}</b> · σ = <b>{f(r2(Math.sqrt(variance)))}</b>
      </p>
    </div>
  );
}

function AnyView({ step }: SceneViewProps) {
  const motion = useStageMotion();
  const [base, setBase] = useState(1);
  const [n, setN] = useState(1);
  useEffect(() => {
    if (step === 1) setN(30);
  }, [step]);
  const shownN = Math.max(1, Math.round(useTween(n, motion, 900)));
  const probs = sumDistribution(BASES[base].probs, shownN);
  const { mean, variance } = moments(probs, shownN);
  return (
    <div className="c-x-stack">
      <div className="c-actions">
        {BASES.map((b, i) => (
          <button key={b.name} type="button" className="c-toggle" aria-pressed={base === i} onClick={() => setBase(i)}>
            {b.name}
          </button>
        ))}
      </div>
      <DistSvg probs={probs} from={shownN} curve={shownN > 1 ? (x) => normalPdf(x, mean, Math.sqrt(variance)) : undefined} label={`Сумма ${shownN} слагаемых`} height={260} />
      <StageSlider label="Слагаемых n" value={n} min={1} max={40} onChange={setN} />
    </div>
  );
}

function IdenticalView() {
  const probs = sumDistribution(DIE, 1);
  return (
    <div className="c-x-stack">
      <DistSvg probs={probs} from={1} label="X + X + … — это n·X: форма одного кубика" height={240} />
      <p className="c-s-readout">10 одинаковых слагаемых X₁ = X₂ = … дают 10·X: значения 10, 20, …, 60 с вероятностью 1/6 каждое — никакого колокола.</p>
    </div>
  );
}

const SCENES_33: SceneDef[] = [
  {
    id: 'cover',
    title: 'ЦПТ',
    layout: 'cover',
    beats: [
      <CoverTitle compact main="Центральная" accent="предельная теорема" lead="Почему сумма многих случайностей почти всегда — колокол." />,
      <>Вопрос залу: бросаем 10 кубиков и складываем. Какое значение суммы типично?</>,
    ],
    View: ({ step }) => <Cover step={step} still={cover33} video={cover33v} poll={{ question: 'Сумма 10 кубиков. Что типично?', options: ['около 35', 'от 10 до 60 поровну', 'около 60'] }} />,
  },
  {
    id: 'dice',
    title: 'Кубики',
    beats: [
      <>Один кубик — ровные столбики.</>,
      <>Два — «домик»: 7 набирается шестью способами, 2 — одним.</>,
      <>Три — уже округлый горб.</>,
      <>
        Десять — колокол: E = <Num>35</Num>, σ ≈ 5,4. С вероятностью ~95 % сумма от 24 до 46.
      </>,
    ],
    View: DiceStepsView,
  },
  {
    id: 'any',
    title: 'Любые слагаемые',
    beats: [
      <>Возьмём что-нибудь совсем не похожее на колокол: перекошенное или двугорбое.</>,
      <>
        <b>ЦПТ:</b> сумма n независимых одинаковых слагаемых близка к <Num>N(nμ, nσ²)</Num> — <b>каким бы ни было</b> одно слагаемое.
      </>,
    ],
    notes: <p>Попробуйте «двугорбый»: при n = 2 у суммы три горба, при n = 10 — уже колокол.</p>,
    View: AnyView,
  },
  {
    id: 'conditions',
    title: 'Условия',
    beats: [
      <>
        Нужны <b>независимость</b> и конечная дисперсия. Если все слагаемые одинаковы, сумма — растянутое одно слагаемое.
      </>,
    ],
    View: IdenticalView,
  },
  {
    id: 'galton',
    title: 'Связь с курсом 2',
    beats: [<>Доска Гальтона — тоже сумма: номер ячейки — сумма m поворотов по 0 или 1. Муавр — Лаплас — частный случай ЦПТ.</>],
    View: () => <Galton3D />,
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Сумма">
        E = <Num>nμ</Num>, D = <Num>nσ²</Num>
      </Card>,
      <Card title="ЦПТ">
        <Num>(Sₙ − nμ) / (σ√n) → N(0, 1)</Num> для любых слагаемых с конечной дисперсией
      </Card>,
      <Card title="Условия">Независимость; ни одно слагаемое не перевешивает</Card>,
    ],
    View: () => <SummaryArt src={artClt} alt="Три кубика над стеклянным колоколом" />,
  },
];

export const Lecture33Stage = stageOf(SCENES_33, 'Урок «Центральная предельная теорема» в сценах');

/* =====================================================================
   3.4 Порядок из хаоса
   ===================================================================== */

const V = [
  [320, 30],
  [40, 330],
  [600, 330],
] as const;

function RulesView({ step }: SceneViewProps) {
  const [pts, setPts] = useState<{ x: number; y: number; v: number }[]>([{ x: 300, y: 250, v: -1 }]);
  useEffect(() => {
    if (step === 0) setPts([{ x: 300, y: 250, v: -1 }]);
  }, [step]);
  const add = () =>
    setPts((prev) => {
      const last = prev[prev.length - 1];
      const v = Math.floor(Math.random() * 3);
      return [...prev, { x: (last.x + V[v][0]) / 2, y: (last.y + V[v][1]) / 2, v }];
    });
  return (
    <div className="c-x-stack">
      <svg viewBox="0 0 640 360" className="c-ch" role="img" aria-label={`Игра хаоса, ${pts.length - 1} шагов`}>
        <polygon points={V.map((p) => p.join(',')).join(' ')} fill="none" stroke="#2e2e34" strokeWidth={2} />
        {V.map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r={10} fill="#ff4fc8" />
        ))}
        {pts.slice(1).map((p, i) => (
          <g key={i}>
            <line x1={pts[i].x} y1={pts[i].y} x2={V[p.v][0]} y2={V[p.v][1]} stroke="#3a3a48" strokeDasharray="4 4" />
            <circle cx={p.x} cy={p.y} r={6} fill="#8290ff" />
          </g>
        ))}
        <circle cx={pts[0].x} cy={pts[0].y} r={7} fill="#fff" />
      </svg>
      <div className="c-actions">
        <button type="button" className="c-btn c-btn--small" onClick={add}>
          Шаг: случайная вершина → середина
        </button>
        <button type="button" className="c-btn c-btn--small c-btn--ghost" onClick={() => setPts([{ x: 300, y: 250, v: -1 }])}>
          Сначала
        </button>
      </div>
    </div>
  );
}

function ManyView({ step }: SceneViewProps) {
  const motion = useStageMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  const target = step === 0 ? 300 : 40000;
  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#0d0d12';
    g.fillRect(0, 0, canvas.width, canvas.height);
    let x = 300;
    let y = 250;
    let done = 0;
    let raf = 0;
    const batch = (count: number) => {
      g.fillStyle = 'rgba(130, 144, 255, 0.9)';
      for (let i = 0; i < count; i += 1) {
        const v = V[Math.floor(Math.random() * 3)];
        x = (x + v[0]) / 2;
        y = (y + v[1]) / 2;
        g.fillRect(x, y, 1.4, 1.4);
      }
      done += count;
    };
    const tick = () => {
      batch(Math.max(5, Math.round(target / 90)));
      if (done < target) raf = requestAnimationFrame(tick);
    };
    if (motion) raf = requestAnimationFrame(tick);
    else batch(target);
    return () => cancelAnimationFrame(raf);
  }, [target, motion]);
  return <canvas ref={ref} width={640} height={360} className="c-x-canvas" aria-label={`${target} точек игры хаоса`} />;
}

/** Расстояние от точки до треугольника (0 внутри): минимум по трём сторонам. */
function distToTriangle(x: number, y: number) {
  const seg = (ax: number, ay: number, bx: number, by: number) => {
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
  };
  const sign = (ax: number, ay: number, bx: number, by: number) => (x - bx) * (ay - by) - (ax - bx) * (y - by);
  const d1 = sign(V[0][0], V[0][1], V[1][0], V[1][1]);
  const d2 = sign(V[1][0], V[1][1], V[2][0], V[2][1]);
  const d3 = sign(V[2][0], V[2][1], V[0][0], V[0][1]);
  const inside = !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  if (inside) return 0;
  return Math.min(seg(V[0][0], V[0][1], V[1][0], V[1][1]), seg(V[1][0], V[1][1], V[2][0], V[2][1]), seg(V[2][0], V[2][1], V[0][0], V[0][1]));
}

/** Старт далеко снаружи: каждый шаг — сжатие вдвое к вершине, расстояние до треугольника не больше половины прежнего. */
function StartView() {
  const rows = useMemo(() => {
    let x = 630;
    let y = 10;
    const out: { k: number; d: number }[] = [];
    const rand = seeded(34);
    for (let k = 0; k <= 8; k += 1) {
      out.push({ k, d: Math.round(distToTriangle(x, y) * 10) / 10 });
      const v = V[Math.floor(rand() * 3)];
      x = (x + v[0]) / 2;
      y = (y + v[1]) / 2;
    }
    return out;
  }, []);
  return (
    <table className="c-x-table">
      <tbody>
        <tr>
          <th>шаг</th>
          {rows.map((r) => (
            <td key={r.k}>{r.k}</td>
          ))}
        </tr>
        <tr>
          <th>до треугольника</th>
          {rows.map((r) => (
            <td key={r.k} className={r.d === 0 ? 'is-hot' : ''}>
              {r.d}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

function FreqView() {
  const counts = useMemo(() => {
    const rand = seeded(3400);
    const c = [0, 0, 0];
    const pairs = Array.from({ length: 9 }, () => 0);
    let prev = 0;
    const N = 30000;
    for (let i = 0; i < N; i += 1) {
      const v = Math.floor(rand() * 3);
      c[v] += 1;
      pairs[v * 3 + prev] += 1;
      prev = v;
    }
    return { c: c.map((x) => x / N), pairs: pairs.map((x) => x / N) };
  }, []);
  return (
    <div className="c-x-stack">
      <HistBars values={counts.c} labels={['угол A', 'угол B', 'угол C']} theory={{ value: 1 / 3, label: '1/3' }} max={0.5} format={(v) => f(r3(v))} height={220} label="Доли точек в трёх углах" />
      <HistBars values={counts.pairs} labels={['AA', 'AB', 'AC', 'BA', 'BB', 'BC', 'CA', 'CB', 'CC']} theory={{ value: 1 / 9, label: '1/9' }} max={0.2} format={(v) => f(r3(v))} height={200} label="Доли в 9 треугольниках второго уровня" />
    </div>
  );
}

const SCENES_34: SceneDef[] = [
  {
    id: 'cover',
    title: 'Хаос',
    layout: 'cover',
    beats: [
      <CoverTitle compact main="Порядок" accent="из хаоса" lead="Точки ставятся наугад — а проявляется строгий фрактал. Почему?" />,
      <>Вопрос залу: ставим точки по случайному правилу тысячи раз. Что получится?</>,
    ],
    View: ({ step }) => <Cover step={step} still={cover34} video={cover34v} poll={{ question: 'Тысячи случайных точек. Что выйдет?', options: ['каша', 'фрактал', 'круг'] }} />,
  },
  {
    id: 'rules',
    title: 'Правила',
    beats: [
      <>Три вершины и начальная точка. Каждый шаг: выбираем вершину наугад (по 1/3) и ставим точку посередине.</>,
      <>Нажимайте «Шаг»: пунктир — к какой вершине шли.</>,
    ],
    View: RulesView,
  },
  {
    id: 'many',
    title: 'Тысячи точек',
    beats: [<>300 точек — облако.</>, <>40 000 — треугольник Серпинского. Это «игра хаоса».</>],
    View: ManyView,
  },
  {
    id: 'start',
    title: 'Начало не важно',
    beats: [
      <>Каждый шаг — сжатие плоскости вдвое к вершине. Расстояние до аттрактора каждый раз делится на 2.</>,
      <>
        Начальная точка хоть за пределами треугольника — через десяток шагов она «прилипает» к <b>аттрактору</b>.
      </>,
    ],
    View: StartView,
  },
  {
    id: 'freq',
    title: 'Частоты',
    beats: [
      <>
        Доля точек в каждом углу → <Num>1/3</Num>, в каждом треугольнике второго уровня → <Num>1/9</Num>.
      </>,
      <>Это частоты последних вершин. Закон больших чисел гарантирует, что картинка проявится при любой удаче.</>,
    ],
    View: FreqView,
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Правило">Половина пути к случайной вершине</Card>,
      <Card title="Аттрактор">Три сжатия вдвое → треугольник Серпинского, начало не важно</Card>,
      <Card title="Вероятность">Частоты 1/3, 1/9… устойчивы по ЗБЧ — отсюда порядок</Card>,
    ],
    View: () => <SummaryArt src={artChaos} alt="Треугольник Серпинского из шариков" />,
  },
];

export const Lecture34Stage = stageOf(SCENES_34, 'Урок «Порядок из хаоса» в сценах');
