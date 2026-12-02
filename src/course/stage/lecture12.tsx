/** Лекция 1.2 «Среднее и медиана» в виде сцен. */
import { type CSSProperties, useEffect, useState } from 'react';
import { formatStatistic as f } from '../../lib/format';
import { mean, median } from '../lectures/lectureMath';
import balanceVideo from '../art/lecture-balance.webm';
import balanceStill from '../art/lecture-balance.webp';
import balanceEnd from '../art/lecture-balance-end.webp';
import { Axis, Card, ChipRow, Cover, CoverTitle, HistBars, Num, StageSlider, SummaryArt, useSize, useTween } from './kit';
import { Seesaw3D } from './Seesaw3D';
import { type LectureStageProps, type SceneDef, type SceneViewProps, Stage, useStageMotion } from './Stage';

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Пример из конспекта: оценки 2, 4, 5, 7, 12 — среднее 6, медиана 5. */
const MARKS = [2, 4, 5, 7, 12];
const MARKS_MEAN = mean(MARKS);

/* ---------- 1. Заставка ---------- */

const CoverView = ({ step }: SceneViewProps) => (
  <Cover
    step={step}
    still={balanceStill}
    video={balanceVideo}
    poll={{ question: 'Грузики в 2, 4, 5, 7, 12. Где опора?', options: ['в 5', 'в 6', 'в 7', 'посередине, в 7'] }}
  />
);

/* ---------- 2. Одно число вместо выборки ---------- */

/** Время в пути до вуза у 12 студентов, мин: хвост вправо, поэтому три меры расходятся. */
const TRAVEL = [8, 10, 12, 12, 12, 14, 15, 17, 20, 24, 35, 52];

function ThreeView({ step }: SceneViewProps) {
  const on = step >= 1;
  return (
    <Axis
      min={0}
      max={56}
      ticks={[0, 10, 20, 30, 40, 50]}
      unit=""
      height={300}
      label="Время в пути у 12 студентов и три меры центра"
      dots={TRAVEL.map((v, i) => ({ key: i, value: v }))}
      marks={[
        { key: 'mo', value: 12, label: 'Mo = 12', tone: 'theory', row: 0, hidden: !on },
        { key: 'me', value: median(TRAVEL), label: `Me = ${f(median(TRAVEL))}`, tone: 'white', row: 1, hidden: !on },
        { key: 'mean', value: mean(TRAVEL), label: `x̄ = ${f(r2(mean(TRAVEL)))}`, tone: 'accent', row: 2, hidden: !on },
      ]}
    />
  );
}

/* ---------- 3. Среднее — центр масс ---------- */

function BalanceView({ step }: SceneViewProps) {
  const motion = useStageMotion();
  const [pivot, setPivot] = useState(3);
  useEffect(() => {
    if (step === 0) setPivot(3);
    if (step === 2) setPivot(MARKS_MEAN);
  }, [step]);
  const torque = MARKS.reduce((s, v) => s + (v - pivot), 0);
  const balanced = Math.abs(torque) < 0.05;
  return (
    <div className="c-s-balance">
      <Seesaw3D values={MARKS} pivot={pivot} motion={motion} label={`Линейка с грузиками в точках ${MARKS.join(', ')}, опора в ${f(pivot)}`} />
      <p className={'c-s-readout' + (balanced ? ' is-ok' : '')} role="status">
        Перевес Σ(xᵢ − опора) = <b>{torque > 0 ? '+' : ''}{f(r2(torque))}</b>
        {balanced ? <span> — равновесие</span> : torque > 0 ? <span> — тянет вправо</span> : <span> — тянет влево</span>}
      </p>
      {step >= 1 ? <StageSlider label="Опора в точке" value={pivot} min={0} max={14} step={0.5} onChange={setPivot} /> : null}
    </div>
  );
}

/* ---------- 4. Отклонения гасят друг друга ---------- */

function DeviationsView({ step }: SceneViewProps) {
  const [ref, { w }] = useSize<HTMLDivElement>();
  // Ось −2…14: сложенные влево отклонения (всего 7 от среднего 6) доходят до −1.
  const u = (w - 48) / 16;
  const X = (v: number) => 24 + (v + 2) * u;
  const rowH = 38;
  const top = 84;
  const stackY = top + MARKS.length * rowH + 28;
  const devs = MARKS.map((v) => v - MARKS_MEAN);
  let leftEnd = MARKS_MEAN;
  let rightEnd = MARKS_MEAN;
  const stacked = devs.map((d) => {
    if (d < 0) {
      const from = leftEnd + d;
      leftEnd = from;
      return { left: X(from), width: -d * u };
    }
    const from = rightEnd;
    rightEnd += d;
    return { left: X(from), width: d * u };
  });
  const sumLeft = -devs.filter((d) => d < 0).reduce((s, d) => s + d, 0);
  const sumRight = devs.filter((d) => d > 0).reduce((s, d) => s + d, 0);
  return (
    <div ref={ref} className="c-s-devs" style={{ height: stackY + 110 }} role="img" aria-label="Отклонения от среднего: слева в сумме 7, справа 7">
      <span className="c-s-devs-axis" style={{ top: 40 }} />
      {MARKS.map((v) => (
        <span key={v} className="c-s-devs-dot" style={{ left: X(v), top: 40 }}>
          <i>{v}</i>
        </span>
      ))}
      <span className="c-s-devs-mean" style={{ left: X(MARKS_MEAN), top: 8, height: stackY + 40 }}>
        <i>x̄ = {f(MARKS_MEAN)}</i>
      </span>
      {devs.map((d, i) => {
        const own = { left: d < 0 ? X(MARKS[i]) : X(MARKS_MEAN), top: top + i * rowH, width: Math.abs(d) * u };
        const pos = step >= 1 ? { ...stacked[i], top: stackY } : own;
        return (
          <span key={i} className={'c-s-arrow ' + (d < 0 ? 'c-s-arrow--neg' : 'c-s-arrow--pos') + (d === 0 ? ' is-hidden' : '')} style={{ ...pos, '--i': i } as CSSProperties}>
            <i>
              {d > 0 ? '+' : '−'}
              {f(Math.abs(d))}
            </i>
          </span>
        );
      })}
      {step >= 1 ? (
        <>
          <span className="c-s-devs-sum c-s-devs-sum--neg" style={{ right: w - X(MARKS_MEAN) + 8, top: stackY + 40 }}>
            слева {devs.filter((d) => d < 0).map((d) => f(-d)).join(' + ')} = {f(sumLeft)}
          </span>
          <span className="c-s-devs-sum c-s-devs-sum--pos" style={{ left: X(MARKS_MEAN) + 8, top: stackY + 40 }}>
            справа {devs.filter((d) => d > 0).map((d) => f(d)).join(' + ')} = {f(sumRight)}
          </span>
        </>
      ) : null}
      {step >= 2 ? <p className="c-s-devs-total">Σ(xᵢ − x̄) = −{f(sumLeft)} + {f(sumRight)} = 0</p> : null}
    </div>
  );
}

/* ---------- 5. Медиана — середина ряда ---------- */

const ROW = [
  { key: 'a', value: 7 },
  { key: 'b', value: 2 },
  { key: 'c', value: 12 },
  { key: 'd', value: 4 },
  { key: 'e', value: 5 },
  { key: 'f', value: 10 },
];

function MedianView({ step }: SceneViewProps) {
  const visible = step >= 2 ? ROW : ROW.slice(0, 5);
  const sorted = [...visible].sort((a, b) => a.value - b.value);
  const order = (step >= 1 ? sorted : visible).map((c) => c.key);
  const n = visible.length;
  const middle = step >= 1 ? (n % 2 ? [sorted[(n - 1) / 2].key] : [sorted[n / 2 - 1].key, sorted[n / 2].key]) : [];
  const me = median(visible.map((c) => c.value));
  return (
    <div className="c-s-median">
      <ChipRow items={ROW.map((c) => ({ ...c, tone: middle.includes(c.key) ? 'theory' : 'accent' }))} order={order} height={140} size={72} />
      <p className="c-s-median-result" aria-live="polite">
        {step === 0 ? (
          <>N = {n}. Где середина?</>
        ) : n % 2 ? (
          <>
            По возрастанию: центральный элемент — <b>Me = {f(me)}</b>
          </>
        ) : (
          <>
            N = 6 — двух центральных: <b>Me = ({sorted[2].value} + {sorted[3].value}) / 2 = {f(me)}</b>
          </>
        )}
      </p>
    </div>
  );
}

/* ---------- 6. Мода ---------- */

const MODE_SETS = [
  { title: 'Размер обуви, 20 студентов', labels: ['36', '37', '38', '39', '40', '41', '42', '43', '44'], values: [1, 2, 3, 5, 4, 2, 1, 1, 1], hot: [3] },
  { title: 'Любимый цвет, 20 студентов', labels: ['синий', 'чёрный', 'белый', 'красный', 'зелёный'], values: [7, 5, 4, 2, 2], hot: [0] },
  { title: 'Во сколько приходят в столовую', labels: ['11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30'], values: [1, 4, 6, 2, 1, 5, 6, 2], hot: [2, 6] },
];

function ModeView({ step }: SceneViewProps) {
  const set = MODE_SETS[Math.min(step, 2)];
  return (
    <div className="c-s-mode">
      <p className="c-s-caption">{set.title}</p>
      <HistBars key={set.title} values={set.values} labels={set.labels} highlight={set.hot} max={7} label={set.title} />
    </div>
  );
}

/* ---------- 7. Когда меры расходятся ---------- */

const SYM = [4, 5, 5, 6, 6, 6, 7, 7, 8];

function TailView({ step }: SceneViewProps) {
  const motion = useStageMotion();
  const [tail, setTail] = useState(0);
  useEffect(() => {
    if (step === 0) setTail(0);
    if (step === 1) setTail(24);
  }, [step]);
  const shown = useTween(tail, motion, 700);
  const xs = SYM.map((v, i) => (i === SYM.length - 1 ? v + shown : v));
  const m = mean(xs);
  return (
    <div className="c-s-tail">
      <Axis
        min={0}
        max={50}
        ticks={[0, 10, 20, 30, 40, 50]}
        height={280}
        label={`Выборка из 9 значений, самое большое — ${f(r2(xs[8]))}`}
        dots={xs.map((v, i) => ({ key: i, value: v, tone: i === 8 && shown > 0.5 ? 'theory' : 'accent' }))}
        marks={[
          { key: 'mo', value: 6, label: 'Mo = 6', tone: 'theory', row: 0 },
          { key: 'me', value: median(xs), label: `Me = ${f(median(xs))}`, tone: 'white', row: 1 },
          { key: 'mean', value: m, label: `x̄ = ${f(r2(m))}`, tone: 'accent', row: 2 },
        ]}
      />
      {step >= 1 ? <StageSlider label="Хвост: последнее значение" value={tail} min={0} max={40} onChange={setTail} show={f(8 + tail)} /> : null}
    </div>
  );
}

/* ---------- 8. Итог ---------- */

const SummaryView = () => <SummaryArt src={balanceEnd} alt="Уравновешенные качели с пятью стеклянными грузиками" />;

/* ---------- Сценарий ---------- */

const SCENES: SceneDef[] = [
  {
    id: 'cover',
    title: 'Центр',
    layout: 'cover',
    beats: [
      <CoverTitle main="Среднее" accent="и медиана" lead="Как описать выборку одним числом — и почему таких чисел несколько." />,
      <>Вопрос залу: на лёгкой линейке одинаковые грузики в точках 2, 4, 5, 7 и 12. Где поставить опору, чтобы линейка не упала?</>,
    ],
    notes: <p>Соберите варианты. Многие скажут «в 5» (середина ряда) или «в 7» (середина линейки). Верный ответ — 6, его покажут качели в сцене 3.</p>,
    View: CoverView,
  },
  {
    id: 'three',
    title: 'Одно число',
    beats: [
      <>Время в пути до вуза у 12 студентов. Каким <b>одним числом</b> описать «типичное» время?</>,
      <>
        Три кандидата: <b>мода</b> — самое частое, <b>медиана</b> — середина ряда, <b>среднее</b> — центр масс.
      </>,
      <>
        Они отвечают на разные вопросы — и здесь расходятся: <Num>12</Num>, <Num>14,5</Num> и <Num>19,25</Num> мин.
      </>,
    ],
    notes: <p>Спросите: «Какое число вы бы назвали типичным временем?» — и почему среднее больше почти всех значений (виноват хвост: 35 и 52 мин).</p>,
    View: ThreeView,
  },
  {
    id: 'balance',
    title: 'Центр масс',
    beats: [
      <>Опора в точке 3 — линейка заваливается вправо: справа перевес.</>,
      <>Двигайте опору ползунком: перевес Σ(xᵢ − опора) меняет знак.</>,
      <>
        Равновесие — ровно в <Num>x̄ = (2 + 4 + 5 + 7 + 12) / 5 = 6</Num>. Среднее — это <b>центр масс</b> выборки.
      </>,
    ],
    notes: <p>Пусть кто-то из зала командует «левее / правее». Обратите внимание: 6 — не середина ряда (5) и не середина линейки (7).</p>,
    View: BalanceView,
  },
  {
    id: 'deviations',
    title: 'Отклонения',
    beats: [
      <>Отклонение xᵢ − x̄ — на сколько значение левее или правее среднего: −4, −2, −1, +1, +6.</>,
      <>Сложим отклонения слева и справа — отрезки одной длины.</>,
      <>
        Отсюда главное свойство среднего: <Num>Σ(xᵢ − x̄) = 0</Num>. Перевес слева в точности гасит перевес справа.
      </>,
    ],
    notes: <p>Это свойство понадобится в уроке 1.3: именно поэтому разброс нельзя мерить «средним отклонением» — оно всегда 0.</p>,
    View: DeviationsView,
  },
  {
    id: 'median',
    title: 'Медиана',
    beats: [
      <>Ряд 7, 2, 12, 4, 5. Где его «середина»?</>,
      <>
        Сначала <b>упорядочим</b>. При нечётном N медиана — центральный элемент: <Num>Me = 5</Num>.
      </>,
      <>
        Добавим 10: N = 6, центральных два — берём полусумму: <Num>Me = 6</Num>.
      </>,
    ],
    notes: <p>Частая ошибка — взять «средний по счёту» элемент без сортировки. Здесь это дало бы 12.</p>,
    View: MedianView,
  },
  {
    id: 'mode',
    title: 'Мода',
    beats: [
      <>
        <b>Мода</b> — значение с наибольшей частотой. У размеров обуви это <Num>39</Num>.
      </>,
      <>Мода работает и для нечисловых данных. Среднего цвета не бывает, а самый частый — есть.</>,
      <>Мод может быть несколько: в столовую приходят в 12:00 и в 14:00 — два пика.</>,
    ],
    notes: <p>Спросите, какая мера подходит для размеров одежды в магазине: закупать нужно самый ходовой размер, а не «средний».</p>,
    View: ModeView,
  },
  {
    id: 'tail',
    title: 'Хвост',
    beats: [
      <>Симметричные данные: среднее, медиана и мода совпали — все равны 6.</>,
      <>Одно значение уезжает вправо — среднее бежит за ним, медиана и мода стоят.</>,
      <>
        Нужна сумма (бюджет, общий вес) — <b>среднее</b>. Нужен «обычный» представитель — <b>медиана</b>. Нужен самый частый вариант —{' '}
        <b>мода</b>.
      </>,
    ],
    notes: <p>Двигайте ползунок туда-обратно. Подробно про выбросы — в уроке 1.4.</p>,
    View: TailView,
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Среднее">
        <Num>x̄ = Σxᵢ / N</Num> — центр масс; <Num>Σ(xᵢ − x̄) = 0</Num>
      </Card>,
      <Card title="Медиана">Середина упорядоченного ряда; при чётном N — полусумма двух центральных</Card>,
      <Card title="Мода">Самое частое значение; работает и для категорий</Card>,
      <Card title="Что выбрать">Симметрия — всё равно; хвост или выбросы — медиана</Card>,
    ],
    notes: <p>Дальше — шаг «Опыт»: те же качели с перетаскиваемыми шариками.</p>,
    View: SummaryView,
  },
];

export function Lecture12Stage({ tail = [], ...rest }: LectureStageProps) {
  return <Stage scenes={[...SCENES, ...tail]} label="Урок «Среднее и медиана» в сценах" {...rest} />;
}
