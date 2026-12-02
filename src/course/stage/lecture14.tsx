/** Лекция 1.4 «Выбросы и устойчивость» в виде сцен. */
import { type CSSProperties, useEffect, useState } from 'react';
import { formatStatistic as f } from '../../lib/format';
import { iqrFences, mean, median, quartiles, variance } from '../lectures/lectureMath';
import outlierVideo from '../art/lecture-outlier.webm';
import outlierStill from '../art/lecture-outlier.webp';
import outlierEnd from '../art/lecture-outlier-end.webp';
import { Axis, Card, Cover, CoverTitle, Num, StageSlider, SummaryArt, useTween } from './kit';
import { type LectureStageProps, type SceneDef, type SceneViewProps, Stage, useStageMotion } from './Stage';

const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

const HEIGHTS = [158, 162, 165, 168, 170, 171, 173, 176, 180];
const TYPO = 1700;
/** Зарплаты отдела, тыс. ₽, и директор. */
const SALARIES = [44, 46, 48, 50, 50, 52, 54, 55, 56];
const BOSS = 2000;
const STAFF = [...SALARIES, BOSS];

/* ---------- 1. Заставка ---------- */

const CoverView = ({ step }: SceneViewProps) => (
  <Cover
    step={step}
    still={outlierStill}
    video={outlierVideo}
    poll={{ question: 'Средняя зарплата 245,5 тыс. Это честно?', options: ['да', 'нет', 'смотря для чего'] }}
  />
);

/* ---------- 2. Что такое выброс ---------- */

const CAUSES = [
  { title: 'Опечатка', text: '1700 см вместо 170: лишний ноль при вводе' },
  { title: 'Сбой прибора', text: 'датчик на секунду выдал 0 или максимум шкалы' },
  { title: 'Редкий случай', text: 'рост баскетболиста 215 см — настоящий, просто редкий' },
];

function WhatView({ step }: SceneViewProps) {
  const xs = step >= 1 ? [...HEIGHTS, TYPO] : HEIGHTS;
  return (
    <div className="c-s-what">
      <Axis
        min={150}
        max={190}
        ticks={[150, 160, 170, 180, 190]}
        height={200}
        label={`Рост ${xs.length} студентов${step >= 1 ? ', одно значение 1700' : ''}`}
        dots={xs.map((v, i) => ({ key: i, value: v, tone: v === TYPO ? 'theory' : 'accent', label: v === TYPO ? ' 1700' : undefined }))}
      />
      {step >= 2 ? (
        <div className="c-s-causes">
          {CAUSES.map((c, i) => (
            <div key={c.title} className="c-s-cause" style={{ '--i': i } as CSSProperties}>
              <b>{c.title}</b>
              <span>{c.text}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* ---------- 3. Среднее бежит, медиана стоит ---------- */

const BASE = [3, 4, 5, 6, 7, 8, 9];

function RunView({ step }: SceneViewProps) {
  const motion = useStageMotion();
  const [delta, setDelta] = useState(0);
  useEffect(() => {
    if (step === 0) setDelta(0);
    if (step === 1) setDelta(42);
  }, [step]);
  const shown = useTween(delta, motion, 900);
  const xs = BASE.map((v, i) => (i === BASE.length - 1 ? v + shown : v));
  const m = mean(xs);
  return (
    <div className="c-s-run">
      <Axis
        min={0}
        max={56}
        ticks={[0, 10, 20, 30, 40, 50]}
        height={250}
        dot={12}
        label={`Семь значений, последнее сдвинуто на ${f(r1(shown))}`}
        dots={xs.map((v, i) => ({ key: i, value: v, tone: i === BASE.length - 1 && shown > 0.5 ? 'theory' : 'accent' }))}
        marks={[
          { key: 'me', value: median(xs), label: `Me = ${f(median(xs))}`, tone: 'white', row: 0 },
          { key: 'mean', value: m, label: `x̄ = ${f(r2(m))}`, tone: 'accent', row: 1 },
        ]}
      />
      <p className="c-s-readout" role="status">
        Сдвиг среднего: Δ / N = {f(r1(shown))} / 7 = <b>{f(r2(shown / 7))}</b> · медиана: <b>0</b>
      </p>
      {step >= 2 ? <StageSlider label="Сдвиг самого большого значения Δ" value={delta} min={0} max={46} onChange={setDelta} /> : null}
    </div>
  );
}

/* ---------- 4. Зарплаты ---------- */

function SalaryView({ step }: SceneViewProps) {
  const cap = 300;
  const m = mean(STAFF);
  const me = median(STAFF);
  const y = (v: number) => `calc(32px + (100% - 64px) * ${Math.min(v, cap) / cap})`;
  return (
    <div className="c-s-salary" role="img" aria-label={`Зарплаты 10 человек: среднее ${f(m)}, медиана ${f(me)} тыс.`}>
      {[0, 100, 200, 300].map((t) => (
        <span key={t} className="c-s-salary-tick" style={{ bottom: y(t) }}>
          {t}
        </span>
      ))}
      {STAFF.map((v, i) => (
        <div key={i} className="c-s-salary-col">
          {/* Колонка уже занимает высоту без отступов 32 px, поэтому доля — от неё; линии ниже считаются от всего блока. */}
          <span className={'c-s-salary-bar' + (v > cap ? ' is-cut' : '')} style={{ height: `${(Math.min(v, cap) / cap) * 100}%` }}>
            <i>{v > cap ? '2 000' : v}</i>
          </span>
          <b>{v > cap ? 'директор' : i + 1}</b>
        </div>
      ))}
      <span className={'c-s-salary-line c-s-salary-line--mean' + (step >= 1 ? '' : ' is-hidden')} style={{ bottom: y(m) }}>
        <i>среднее {f(m)}</i>
      </span>
      <span className={'c-s-salary-line c-s-salary-line--median' + (step >= 2 ? '' : ' is-hidden')} style={{ bottom: y(me) }}>
        <i>медиана {f(me)}</i>
      </span>
    </div>
  );
}

/* ---------- 5. Правило 1,5·IQR ---------- */

function FenceView({ step }: SceneViewProps) {
  const { q1, q3 } = quartiles(STAFF);
  const { low, high, iqr } = iqrFences(STAFF);
  return (
    <Axis
      min={30}
      max={80}
      ticks={[30, 40, 50, 60, 70, 80]}
      height={290}
      label={`Зарплаты: Q₁ = ${q1}, Q₃ = ${q3}, границы ${f(low)} и ${f(high)}`}
      dots={STAFF.map((v, i) => ({ key: i, value: v, tone: v > high && step >= 2 ? 'theory' : 'accent', label: v === BOSS ? ' 2000' : undefined }))}
      bands={[{ key: 'box', from: q1, to: q3, label: `IQR = ${q3} − ${q1} = ${iqr}`, tone: 'accent' }]}
      marks={[
        { key: 'lo', value: low, label: `Q₁ − 1,5·IQR = ${f(low)}`, tone: 'theory', row: 0, hidden: step < 1 },
        { key: 'hi', value: high, label: `Q₃ + 1,5·IQR = ${f(high)}`, tone: 'theory', row: 1, hidden: step < 1 },
      ]}
    />
  );
}

/* ---------- 6. z-оценка ---------- */

const zScores = (xs: number[]) => {
  const m = mean(xs);
  const s = Math.sqrt(variance(xs));
  return { m, s, z: xs.map((x) => (x - m) / s) };
};

function ZView({ step }: SceneViewProps) {
  const xs = step >= 1 ? [...HEIGHTS, TYPO] : HEIGHTS;
  const { m, s, z } = zScores(xs);
  return (
    <div className="c-s-z">
      <p className="c-s-caption">
        x̄ = {f(r1(m))} см, σ = {f(r1(s))} см · ось — в единицах σ
      </p>
      <Axis
        min={-4}
        max={4}
        ticks={[-3, -2, -1, 0, 1, 2, 3]}
        height={220}
        dot={16}
        label={`z-оценки ${xs.length} значений`}
        dots={z.map((v, i) => ({ key: i, value: v, tone: xs[i] === TYPO ? 'theory' : 'accent', label: xs[i] === TYPO ? ` z = ${f(r2(v))}` : undefined }))}
        bands={[
          { key: 'lo', from: -4, to: -3, tone: 'theory' },
          { key: 'hi', from: 3, to: 4, label: '|z| > 3', tone: 'theory' },
        ]}
      />
      {step >= 2 ? (
        <p className="c-s-readout">
          При N = 10 больше <b>√(N − 1) = 3</b> не бывает: правило |z| &gt; 3 здесь не сработает никогда.
        </p>
      ) : null}
    </div>
  );
}

/* ---------- 7. Чем больше N ---------- */

const NS = [5, 10, 20, 50, 100, 200, 500, 1000];

function SizeView({ step }: SceneViewProps) {
  const [index, setIndex] = useState(1);
  useEffect(() => {
    if (step === 0) setIndex(1);
    if (step === 1) setIndex(4);
    if (step === 2) setIndex(7);
  }, [step]);
  const n = NS[index];
  const W = 640;
  const H = 260;
  const base = H - 30;
  const X = (v: number) => 40 + ((Math.log10(v) - Math.log10(5)) / (3 - Math.log10(5))) * (W - 60);
  const Y = (shift: number) => base - (shift / 200) * (base - 20);
  const curve = Array.from({ length: 80 }, (_, i) => 5 * 200 ** (i / 79))
    .map((v, i) => `${i ? 'L' : 'M'}${X(v).toFixed(1)},${Y(1000 / v).toFixed(1)}`)
    .join('');
  return (
    <div className="c-s-size">
      <svg viewBox={`0 0 ${W} ${H}`} className="c-s-squares" role="img" aria-label={`Сдвиг среднего от одной ошибки +1000 при N = ${n}: ${f(1000 / n)}`}>
        <path d={curve} className="c-s-curve" />
        <line x1={40} x2={W - 20} y1={base} y2={base} className="c-s-axis" />
        {NS.map((v) => (
          <text key={v} x={X(v)} y={H - 8} className="c-s-tick">
            {v}
          </text>
        ))}
        <g className="c-s-size-pt" style={{ transform: `translate(${X(n)}px, ${Y(1000 / n)}px)` }}>
          <circle r={10} />
          <text y={-18}>{f(1000 / n)}</text>
        </g>
      </svg>
      <p className="c-s-readout" role="status">
        Одна ошибка +1000 при N = <b>{n}</b> сдвигает среднее на 1000 / {n} = <b>{f(1000 / n)}</b>
      </p>
      <StageSlider label="Объём выборки N" value={index} min={0} max={NS.length - 1} show={String(n)} onChange={setIndex} />
    </div>
  );
}

/* ---------- 8. Что делать с выбросом ---------- */

const ACTIONS = [
  { title: 'Опечатка', text: 'Исправить по источнику: 1700 → 170' },
  { title: 'Сбой прибора', text: 'Убрать и записать в отчёте, сколько и почему' },
  { title: 'Настоящий редкий случай', text: 'Оставить. Описывать медианой и IQR' },
];

function ActView({ step }: SceneViewProps) {
  return (
    <div className="c-s-flow">
      <div className="c-s-flow-root">Нашли выброс → сначала понять, откуда он</div>
      <div className="c-s-flow-branches">
        {ACTIONS.map((a, i) => (
          <div key={a.title} className={'c-s-cause' + (step >= 1 ? '' : ' is-hidden')} style={{ '--i': i } as CSSProperties}>
            <b>{a.title}</b>
            <span>{a.text}</span>
          </div>
        ))}
      </div>
      {step >= 2 ? <p className="c-s-flow-never">Не удалять молча: без выбросов «красивые» данные могут врать сильнее.</p> : null}
    </div>
  );
}

/* ---------- 9. Итог ---------- */

const SummaryView = () => <SummaryArt src={outlierEnd} alt="Диаграмма размаха из стекла и хрома и малиновый выброс за усом" />;

/* ---------- Сценарий ---------- */

const SCENES: SceneDef[] = [
  {
    id: 'cover',
    title: 'Выбросы',
    layout: 'cover',
    beats: [
      <CoverTitle compact main="Выбросы" accent={'и устойчивость'} lead="Одно странное значение может испортить среднее. Медиана при этом стоит на месте." />,
      <>Вопрос залу: в отделе 9 человек получают 44–56 тыс., директор — 2 млн. Средняя зарплата 245,5 тыс. Это честное описание?</>,
    ],
    notes: <p>Правильный ответ — «смотря для чего»: для фонда оплаты труда среднее верное, для «типичного сотрудника» — нет. Вернёмся в сцене 4.</p>,
    View: CoverView,
  },
  {
    id: 'what',
    title: 'Что это',
    beats: [
      <>Рост 9 студентов: 158…180 см.</>,
      <>
        Десятое значение — <Num>1700</Num>. Это <b>выброс</b>: значение, резко отличающееся от остальных.
      </>,
      <>Причины бывают разные. Поэтому выброс нельзя молча удалять — сначала нужно понять, откуда он.</>,
    ],
    notes: <p>Спросите, какая причина у «1700» — почти наверняка лишний ноль. А у роста 215? Это может быть правдой.</p>,
    View: WhatView,
  },
  {
    id: 'run',
    title: 'Устойчивость',
    beats: [
      <>Семь значений 3…9: среднее и медиана — 6.</>,
      <>
        Утащим самое большое на 42 вправо. Среднее выросло на <Num>42 / 7 = 6</Num>, медиана не сдвинулась.
      </>,
      <>
        Медиана зависит только от <b>порядка</b>. Медиана и IQR — <b>устойчивые</b> (робастные). Среднее, σ и размах — нет.
      </>,
    ],
    notes: <p>Двигайте ползунок: медиана не шелохнётся, пока значение остаётся правее середины.</p>,
    View: RunView,
  },
  {
    id: 'salary',
    title: 'Зарплаты',
    beats: [
      <>Девять сотрудников и директор.</>,
      <>
        Среднее <Num>245,5</Num> — выше, чем у 9 человек из 10. «Средний сотрудник» столько не получает.
      </>,
      <>
        Медиана <Num>51</Num> — типичная зарплата. Для данных с хвостом честнее сообщать медиану.
      </>,
    ],
    notes: <p>Поэтому статистические службы публикуют и среднюю, и медианную зарплату. Спросите, какую из них чаще цитируют в новостях.</p>,
    View: SalaryView,
  },
  {
    id: 'fence',
    title: '1,5·IQR',
    beats: [
      <>
        Квартили зарплат: <Num>Q₁ = 48</Num>, <Num>Q₃ = 55</Num>, IQR = 7.
      </>,
      <>
        Границы: Q₁ − 1,5·IQR = <Num>37,5</Num> и Q₃ + 1,5·IQR = <Num>65,5</Num>. Так рисуют «усы» диаграммы размаха.
      </>,
      <>Всё, что за границами, — подозрительно. Директор далеко за верхней. Правило устойчиво само: выброс почти не двигает квартили.</>,
    ],
    notes: <p>Обратите внимание: граница 65,5 построена по данным с директором — и всё равно его поймала.</p>,
    View: FenceView,
  },
  {
    id: 'z',
    title: 'z-оценка',
    beats: [
      <>
        <Num>z = (x − x̄) / σ</Num> — на сколько σ значение отстоит от среднего. Обычно |z| &gt; 3 считают выбросом.
      </>,
      <>
        Добавим 1700 см: выброс раздувает и x̄, и σ — и получает всего <Num>z ≈ 3</Num>. Он сам себя прячет.
      </>,
      <>При сильных выбросах и малых N правило 1,5·IQR надёжнее z-оценки.</>,
    ],
    notes: <p>Факт для сильных студентов: при делении на N максимум |z| равен √(N − 1). При N ≤ 10 правило «|z| &gt; 3» бесполезно.</p>,
    View: ZView,
  },
  {
    id: 'size',
    title: 'Объём',
    beats: [
      <>
        Одна ошибка +1000 в выборке из 10 значений сдвигает среднее на <Num>100</Num>.
      </>,
      <>
        При N = 100 — уже на <Num>10</Num>.
      </>,
      <>
        При N = 1000 — на <Num>1</Num>. Сдвиг Δ / N убывает с ростом выборки.
      </>,
    ],
    notes: <p>Но не исчезает: тысяча «маленьких» ошибок в одну сторону сдвинет среднее так же, как одна большая.</p>,
    View: SizeView,
  },
  {
    id: 'act',
    title: 'Что делать',
    beats: [
      <>Нашли выброс — сначала выясните причину.</>,
      <>Опечатку исправьте, сбой уберите с пометкой, настоящий редкий случай оставьте.</>,
      <>Никогда не удаляйте выбросы молча, «чтобы было красиво».</>,
    ],
    notes: <p>Правило для отчёта: сколько значений убрали, по какому правилу и почему. Тогда любой может повторить анализ и проверить, не изменился ли вывод.</p>,
    View: ActView,
  },
  {
    id: 'summary',
    title: 'Итог',
    beats: [
      <Card title="Чувствительность">
        Один сдвиг на Δ двигает среднее на <Num>Δ / N</Num>, медиану — нет
      </Card>,
      <Card title="Устойчивые меры">Медиана и IQR; неустойчивые — среднее, σ, размах</Card>,
      <Card title="Правило 1,5·IQR">За границами Q₁ − 1,5·IQR и Q₃ + 1,5·IQR — подозрительно</Card>,
      <Card title="z-оценка">|z| &gt; 3 — выброс, но сам выброс раздувает σ</Card>,
    ],
    notes: <p>Дальше — шаг «Опыт»: утащите точку вправо и увеличьте N.</p>,
    View: SummaryView,
  },
];

export function Lecture14Stage({ tail = [], ...rest }: LectureStageProps) {
  return <Stage scenes={[...SCENES, ...tail]} label="Урок «Выбросы и устойчивость» в сценах" {...rest} />;
}
