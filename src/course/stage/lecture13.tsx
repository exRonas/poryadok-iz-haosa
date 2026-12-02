/** Лекция 1.3 «Разброс» в виде сцен. */
import { type CSSProperties, useEffect, useMemo, useState } from 'react';
import { formatStatistic as f } from '../../lib/format';
import { mean, quartiles, variance } from '../lectures/lectureMath';
import spreadVideo from '../art/lecture-spread.webm';
import spreadStill from '../art/lecture-spread.webp';
import spreadEnd from '../art/lecture-spread-end.webp';
import { Axis, Card, ChipRow, Cover, CoverTitle, gauss, HistBars, Num, seeded, StageSlider, SummaryArt, useTween } from './kit';
import { type LectureStageProps, type SceneDef, type SceneViewProps, Stage, useStageMotion } from './Stage';

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Две группы со средним 10: тесная и рассыпанная. */
const GROUP_A = [8, 9, 9, 10, 10, 10, 11, 11, 12];
const GROUP_B = [2, 4, 6, 9, 10, 11, 14, 16, 18];
/** Опечатка: 18 записали как 81. */
const TYPO = 81;

/* ---------- 1. Заставка ---------- */

const CoverView = ({ step }: SceneViewProps) => (
  <Cover step={step} still={spreadStill} video={spreadVideo} poll={{ question: 'Средний балл обеих групп — 10. Группы одинаковые?', options: ['да', 'нет', 'не хватает данных'] }} />
);

/* ---------- 2. Одинаковое среднее ---------- */

function SameMeanView({ step }: SceneViewProps) {
  return (
    <div className="c-s-pair">
      {[
        { name: 'Группа А', xs: GROUP_A },
        { name: 'Группа Б', xs: GROUP_B },
      ].map(({ name, xs }) => (
        <div key={name}>
          <p className="c-s-caption">{name}</p>
          <Axis
            min={0}
            max={20}
            ticks={[0, 5, 10, 15, 20]}
            height={170}
            label={`${name}: ${xs.join(', ')}`}
            dots={xs.map((v, i) => ({ key: i, value: v }))}
            marks={[{ key: 'm', value: 10, label: 'x̄ = 10', tone: 'theory', hidden: step < 1 }]}
            bands={[{ key: 'r', from: Math.min(...xs), to: Math.max(...xs), label: `от ${Math.min(...xs)} до ${Math.max(...xs)}`, tone: 'accent', hidden: step < 2 }]}
          />
        </div>
      ))}
    </div>
  );
}

/* ---------- 3. Размах ---------- */

function RangeView({ step }: SceneViewProps) {
  const typo = step >= 1;
  const xs = typo ? GROUP_B.map((v) => (v === 18 ? TYPO : v)) : GROUP_B;
  const lo = Math.min(...xs);
  const hi = Math.max(...xs);
  return (
    <div className="c-s-range">
      <Axis
        min={0}
        max={typo ? 85 : 20}
        ticks={typo ? [0, 20, 40, 60, 80] : [0, 5, 10, 15, 20]}
        height={240}
        label={`Группа Б, размах ${hi - lo}`}
        dots={xs.map((v, i) => ({ key: i, value: v, tone: v === TYPO ? 'theory' : 'accent' }))}
        bands={[{ key: 'r', from: lo, to: hi, label: `R = ${hi} − ${lo} = ${hi - lo}`, tone: typo ? 'theory' : 'accent' }]}
      />
    </div>
  );
}

/* ---------- 4. Квартили и IQR ---------- */

function IqrView({ step }: SceneViewProps) {
  const typo = step >= 3;
  const xs = typo ? GROUP_B.map((v) => (v === 18 ? TYPO : v)) : GROUP_B;
  const { q1, q3 } = quartiles(xs);
  const quart = new Set(step >= 1 ? [1, 2, 6, 7] : []); // индексы 4, 6 и 14, 16 в упорядоченном ряду
  const items = xs.map((v, i) => ({ key: i, value: v, tone: (step >= 1 && i === 4 ? 'white' : quart.has(i) ? 'theory' : 'accent') as 'white' | 'theory' | 'accent' }));
  return (
    <div className="c-s-iqr">
      <ChipRow items={items} order={xs.map((_, i) => i)} height={96} size={56} gaps={step >= 1 ? [4, 5] : []} />
      {step >= 1 ? (
        <p className="c-s-median-result">
          Нижняя половина 2, 4, 6, 9 → <b>Q₁ = 5</b> · медиана 10 · верхняя 11, 14, 16, {typo ? TYPO : 18} → <b>Q₃ = 15</b>
        </p>
      ) : null}
      {step >= 2 ? (
        <Axis
          min={0}
          max={typo ? 85 : 20}
          ticks={typo ? [0, 20, 40, 60, 80] : [0, 5, 10, 15, 20]}
          height={170}
          label={`Ящик от Q₁ = ${q1} до Q₃ = ${q3}`}
          dots={xs.map((v, i) => ({ key: i, value: v, tone: v === TYPO ? 'theory' : 'accent' }))}
          bands={[{ key: 'iqr', from: q1, to: q3, label: `IQR = ${q3} − ${q1} = ${q3 - q1}`, tone: 'accent' }]}
        />
      ) : null}
    </div>
  );
}

/* ---------- 5–6. Квадраты отклонений ---------- */

const SQ = [6, 9, 10, 11, 14];
const SQ_MEAN = mean(SQ);

/** Отклонения, их квадраты, средний квадрат D и его сторона σ. Растяжение k — вокруг среднего. */
function Squares({ k = 1, lo, hi, showSquares, showD, showSigma }: { k?: number; lo: number; hi: number; showSquares: boolean; showD: boolean; showSigma: boolean }) {
  const W = 640;
  const H = 330;
  const base = H - 40;
  const u = (W - 80) / (hi - lo);
  const X = (v: number) => 40 + (v - lo) * u;
  const xs = SQ.map((v) => SQ_MEAN + k * (v - SQ_MEAN));
  const D = variance(xs);
  const sigma = Math.sqrt(D);
  const dSide = sigma * u;
  const dX = X(hi) - dSide - 8;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="c-s-squares" role="img" aria-label={`Квадраты отклонений, D = ${f(r2(D))}, σ = ${f(r2(sigma))}`}>
      {showSigma ? <rect x={X(SQ_MEAN - sigma)} y={24} width={2 * sigma * u} height={base - 24} className="c-s-sigma-band" /> : null}
      {showSquares
        ? xs.map((v, i) => {
            const d = v - SQ_MEAN;
            if (!d) return null;
            const side = Math.abs(d) * u;
            return (
              <g key={i}>
                <rect x={Math.min(X(v), X(SQ_MEAN))} y={base - side} width={side} height={side} className="c-s-sq" style={{ '--i': i } as CSSProperties} />
                <text x={Math.min(X(v), X(SQ_MEAN)) + side / 2} y={base - side - 6} className="c-s-sq-num">
                  {f(r2(d * d))}
                </text>
              </g>
            );
          })
        : null}
      {xs.map((v, i) => {
        const d = v - SQ_MEAN;
        return d ? <line key={i} x1={X(SQ_MEAN)} x2={X(v)} y1={base + 0.5} y2={base + 0.5} className="c-s-dev-line" /> : null;
      })}
      <line x1={20} x2={W - 20} y1={base} y2={base} className="c-s-axis" />
      <line x1={X(SQ_MEAN)} x2={X(SQ_MEAN)} y1={16} y2={base + 8} className="c-s-mean-line" />
      <text x={X(SQ_MEAN)} y={12} className="c-s-mean-text">
        x̄ = {f(SQ_MEAN)}
      </text>
      {xs.map((v, i) => (
        <g key={i} style={{ transform: `translateX(${X(v)}px)`, transition: 'transform 0.5s' }}>
          <circle cx={0} cy={base} r={8} className="c-s-pt" />
          <text x={0} y={base + 26} className="c-s-tick">
            {v - SQ_MEAN === 0 ? '0' : `${v - SQ_MEAN > 0 ? '+' : '−'}${f(r2(Math.abs(v - SQ_MEAN)))}`}
          </text>
        </g>
      ))}
      {showD ? (
        <g className="c-s-dsq">
          <rect x={dX} y={base - dSide} width={dSide} height={dSide} />
          <text x={dX + dSide / 2} y={base - dSide / 2 + 6}>
            D = {f(r2(D))}
          </text>
          {showSigma ? (
            <text x={dX + dSide / 2} y={base + 26} className="c-s-dsq-side">
              σ = {f(r2(sigma))}
            </text>
          ) : null}
        </g>
      ) : null}
    </svg>
  );
}

function SquaresView({ step }: SceneViewProps) {
  return (
    <div className="c-s-sqview">
      <Squares lo={0} hi={20} showSquares={step >= 1} showD={step >= 2} showSigma={step >= 3} />
      <p className="c-s-median-result" aria-live="polite">
        {step === 0 ? <>Отклонения: −4, −1, 0, +1, +4. Их сумма — 0, усреднять бесполезно.</> : null}
        {step === 1 ? <>Квадраты: 16, 1, 0, 1, 16 — все неотрицательны, большие весят больше.</> : null}
        {step >= 2 ? (
          <>
            <b>D = (16 + 1 + 0 + 1 + 16) / 5 = 6,8</b>
            {step >= 3 ? <> · σ = √6,8 ≈ 2,61</> : null}
          </>
        ) : null}
      </p>
    </div>
  );
}

function StretchView({ step }: SceneViewProps) {
  const motion = useStageMotion();
  const [k, setK] = useState(1);
  useEffect(() => {
    if (step === 0) setK(1);
    if (step === 1) setK(2);
  }, [step]);
  const shown = useTween(k, motion, 800);
  const base = variance(SQ);
  return (
    <div className="c-s-sqview">
      <Squares k={shown} lo={-10} hi={30} showSquares showD showSigma />
      <p className="c-s-median-result" aria-live="polite">
        Растяжение ×{f(r2(shown))}: σ = {f(r2(Math.sqrt(base)))} × {f(r2(shown))} = <b>{f(r2(Math.sqrt(base) * shown))}</b> · D = {f(r2(base))} × {f(r2(shown * shown))} ={' '}
        <b>{f(r2(base * shown * shown))}</b>
      </p>
      {step >= 1 ? <StageSlider label="Растянуть в" value={k} min={0.5} max={3} step={0.1} show={`${f(k)} раза`} onChange={setK} /> : null}
    </div>
  );
}

/* ---------- 7. Как читать σ ---------- */

const HEIGHTS = (() => {
  const rand = seeded(1703);
  return Array.from({ length: 2000 }, () => 170 + 8 * gauss(rand));
})();

function SigmaView({ step }: SceneViewProps) {
  const m = mean(HEIGHTS);
  const s = Math.sqrt(variance(HEIGHTS));
  const bins = Array.from({ length: 30 }, (_, i) => HEIGHTS.filter((h) => h >= 140 + i * 2 && h < 142 + i * 2).length);
  const share = (k: number) => HEIGHTS.filter((h) => Math.abs(h - m) <= k * s).length / HEIGHTS.length;
  const W = 640;
  const H = 300;
  const base = H - 30;
  const X = (v: number) => 20 + ((v - 140) / 60) * (W - 40);
  const top = Math.max(...bins);
  const bands = [3, 2, 1].filter((k) => step >= k);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="c-s-squares" role="img" aria-label={`Рост 2000 человек: x̄ = ${f(r2(m))}, σ = ${f(r2(s))}`}>
      {bands.map((k) => (
        <g key={k} className={`c-s-sband c-s-sband--${k}`}>
          <rect x={X(m - k * s)} y={8} width={X(m + k * s) - X(m - k * s)} height={base - 8} />
          <text x={X(m + k * s) - 6} y={8 + k * 18} textAnchor="end">
            ±{k}σ: {f(Math.round(share(k) * 1000) / 10)} %
          </text>
        </g>
      ))}
      {bins.map((c, i) => {
        const h = (c / top) * (base - 60);
        return <rect key={i} x={X(140 + i * 2) + 1} y={base - h} width={X(142) - X(140) - 2} height={h} rx={2} className="c-s-bin" style={{ '--i': i } as CSSProperties} />;
      })}
      <line x1={20} x2={W - 20} y1={base} y2={base} className="c-s-axis" />
      {[150, 160, 170, 180, 190].map((t) => (
        <text key={t} x={X(t)} y={H - 8} className="c-s-tick">
          {t}
        </text>
      ))}
    </svg>
  );
}

/* ---------- 8. Исправленная дисперсия ---------- */

function CorrectionView({ step }: SceneViewProps) {
  const [n, setN] = useState(3);
  useEffect(() => {
    if (step === 0) setN(3);
    if (step === 2) setN(30);
  }, [step]);
  // 3000 выборок объёма n из совокупности с дисперсией 1: среднее D и среднее S².
  const { d, s2 } = useMemo(() => {
    const rand = seeded(42 + n);
    let sumD = 0;
    const runs = 3000;
    for (let r = 0; r < runs; r += 1) {
      const xs = Array.from({ length: n }, () => gauss(rand));
      sumD += variance(xs);
    }
    const avg = sumD / runs;
    return { d: avg, s2: (avg * n) / (n - 1) };
  }, [n]);
  return (
    <div className="c-s-correction">
      <p className="c-s-caption">Среднее по 3000 выборкам объёма N = {n}; истинная дисперсия — 1</p>
      <HistBars
        values={[d, s2]}
        labels={['D: делим на N', 'S²: делим на N − 1']}
        max={1.3}
        format={(v) => f(r2(v))}
        theory={{ value: 1, label: 'σ² = 1' }}
        highlight={[1]}
        height={260}
        label={`При N = ${n}: среднее D = ${f(r2(d))}, среднее S² = ${f(r2(s2))}`}
      />
      {step >= 1 ? <StageSlider label="Объём выборки N" value={n} min={2} max={40} onChange={setN} /> : null}
    </div>
  );
}

/* ---------- 9. Итог ---------- */

const SummaryView = () => <SummaryArt src={spreadEnd} alt="Хромовый колокол Гаусса и стеклянные кольца на расстоянии σ и 2σ" />;

/* ---------- Сценарий ---------- */

const SCENES: SceneDef[] = [
  {
    id: 'cover',
    title: 'Разброс',
    layout: 'cover',
    beats: [
      <CoverTitle main="Разброс" accent="вокруг центра" lead="Одного центра мало: важно ещё, насколько значения рассыпаны вокруг него." />,
      <>Вопрос залу: у двух групп средний балл 10. Можно ли сказать, что группы одинаковые?</>,
    ],
    notes: <p>Большинство ответит «не хватает данных» — и это правильная интуиция. Следующая сцена показывает почему.</p>,
    View: CoverView,
  },
  {
    id: 'same',
    title: 'Одно среднее',
    beats: [
      <>Две группы по 9 человек. Баллы А и Б.</>,
      <>
        Среднее у обеих одинаковое: <Num>x̄ = 10</Num>.
      </>,
      <>
        Но А укладывается в 8…12, а Б — в 2…18. Нужна мера <b>разброса</b>: насколько значения рассыпаны вокруг центра.
      </>,
    ],
    notes: <p>Спросите, в какой группе легче учить: одинаковое среднее, а задача преподавателя совсем разная.</p>,
    View: SameMeanView,
  },
  {
    id: 'range',
    title: 'Размах',
    beats: [
      <>
        <b>Размах</b> R = max − min. Для группы Б: <Num>18 − 2 = 16</Num>.
      </>,
      <>
        Опечатка: вместо 18 записали 81. Размах — <Num>79</Num>!
      </>,
      <>Размах зависит только от двух крайних чисел — одно неверное значение ломает его целиком.</>,
    ],
    notes: <p>Опечатки с переставленными цифрами — самые частые в ручном вводе. Вернёмся к ним в уроке 1.4.</p>,
    View: RangeView,
  },
  {
    id: 'iqr',
    title: 'IQR',
    beats: [
      <>Упорядочим группу Б. Медиана 10 делит ряд на нижнюю и верхнюю половины.</>,
      <>
        <b>Квартили</b>: Q₁ — медиана нижней половины, Q₃ — верхней. <Num>Q₁ = 5</Num>, <Num>Q₃ = 15</Num>.
      </>,
      <>
        <b>Межквартильный размах</b> IQR = Q₃ − Q₁ = <Num>10</Num>: здесь лежит средняя половина выборки.
      </>,
      <>Та же опечатка 81 — а ящик не сдвинулся: IQR не смотрит на крайние значения.</>,
    ],
    notes: <p>Центральный элемент при нечётном N не входит ни в одну половину — так считают и в экспериментах сайта.</p>,
    View: IqrView,
  },
  {
    id: 'squares',
    title: 'Квадраты',
    beats: [
      <>
        Выборка 6, 9, 10, 11, 14, среднее 10. Отклонения в сумме дают 0 — так разброс не измерить.
      </>,
      <>
        Возведём отклонения в квадрат — буквально: квадраты со стороной |xᵢ − x̄|.
      </>,
      <>
        <b>Дисперсия</b> D — средняя площадь этих квадратов: <Num>D = 34 / 5 = 6,8</Num>.
      </>,
      <>
        Площадь — в квадратных единицах. Сторона среднего квадрата — <b>стандартное отклонение</b> <Num>σ = √D ≈ 2,61</Num>.
      </>,
    ],
    notes: <p>Покажите, что большие отклонения весят непропорционально больше: два крайних квадрата дают 32 из 34.</p>,
    View: SquaresView,
  },
  {
    id: 'stretch',
    title: 'Растяжение',
    beats: [
      <>Растянем выборку вокруг среднего — что будет с σ и D?</>,
      <>
        В 2 раза шире: σ выросло в <Num>2</Num> раза, D — в <Num>4</Num>.
      </>,
      <>
        σ — в тех же единицах, что и данные (см, баллы), D — в квадратных. Рядом со средним уместна только σ.
      </>,
    ],
    notes: <p>Попросите зал предсказать D при растяжении в 3 раза до того, как двигать ползунок (ответ: в 9 раз).</p>,
    View: StretchView,
  },
  {
    id: 'sigma',
    // Без «σ»: подпись сцены набирается капсом, и σ превратилась бы в Σ — знак суммы.
    title: '68–95–99,7',
    beats: [
      <>Рост 2000 человек — гистограмма «колоколом».</>,
      <>
        В коридоре x̄ ± σ лежит около <Num>68 %</Num> значений…
      </>,
      <>
        …в x̄ ± 2σ — около <Num>95 %</Num>…
      </>,
      <>
        …в x̄ ± 3σ — почти все, <Num>99,7 %</Num>. Одно число σ говорит, что обычно, а что редкость.
      </>,
    ],
    notes: <p>Правило 68–95–99,7 верно для данных «колоколом». Для перекошенных данных доли другие.</p>,
    View: SigmaView,
  },
  {
    id: 'correction',
    title: 'S²',
    beats: [
      <>
        По маленькой выборке D <b>занижает</b> разброс: при N = 3 в среднем выходит 2/3 от истинного.
      </>,
      <>
        Поэтому делят на N − 1: <Num>S² = Σ(xᵢ − x̄)² / (N − 1)</Num>. Двигайте N.
      </>,
      <>При N = 30 разница уже около 3 %. В экспериментах сайта используется S².</>,
    ],
    notes: <p>Причина: отклонения считаются от выборочного среднего, которое подстроено под эти же данные, и сумма квадратов получается меньше.</p>,
    View: CorrectionView,
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Размах">R = max − min — просто, но ломается от одного значения</Card>,
      <Card title="IQR">Q₃ − Q₁ — средняя половина выборки, устойчив к крайним значениям</Card>,
      <Card title="Дисперсия">
        <Num>D = Σ(xᵢ − x̄)² / N</Num>, <Num>σ = √D</Num> — в единицах данных
      </Card>,
      <Card title="Правило">x̄ ± σ ≈ 68 %, ± 2σ ≈ 95 %, ± 3σ ≈ 99,7 %</Card>,
    ],
    notes: <p>Дальше — шаг «Опыт»: растяжение выборки и квадраты отклонений вживую.</p>,
    View: SummaryView,
  },
];

export function Lecture13Stage({ tail = [], ...rest }: LectureStageProps) {
  return <Stage scenes={[...SCENES, ...tail]} label="Урок «Разброс» в сценах" {...rest} />;
}
