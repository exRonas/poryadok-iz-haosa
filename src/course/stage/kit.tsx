/** Общие детали сцен: заставка, итоговая картинка, числовая ось с точками и отметками, ряд фишек, столбики. */
import { type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { formatStatistic as f } from '../../lib/format';
import { alphaVideoSupported } from '../Art';
import { type LectureStageProps, type SceneDef, Stage, useStageMotion } from './Stage';

/** Компонент лекции из списка сцен: урок добавит к ним свои главы (опыт, вопросы, дальше). */
export function stageOf(scenes: SceneDef[], label: string) {
  return function LectureStage({ tail = [], ...rest }: LectureStageProps) {
    return <Stage scenes={[...scenes, ...tail]} label={label} {...rest} />;
  };
}

/** Функция нормального распределения Φ(z) (приближение Абрамовица — Стиган, точность ~1e-7). */
export function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

/** Размер блока: сцены раскладывают элементы в пикселях. */
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 640, h: 360 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = () => setSize({ w: el.clientWidth || 640, h: el.clientHeight || 360 });
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

export const Num = ({ children }: { children: ReactNode }) => <span className="c-s-num">{children}</span>;

export const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <span className="c-s-card">
    <span className="c-s-card-title">{title}</span>
    <span className="c-s-card-body">{children}</span>
  </span>
);

/** Заголовок заставки: первое слово белое, остальное — акцентом. */
export const CoverTitle = ({ main, accent, lead, compact = false }: { main: string; accent: string; lead: string; compact?: boolean }) => (
  <>
    <span className={'c-s-title' + (compact ? ' c-s-title--compact' : '')}>
      {main}
      <br />
      <em>{accent}</em>
    </span>
    <span className="c-s-lead">{lead}</span>
  </>
);

/** Заставка: анимация из Blender (или кадр, если движение выключено) и вопрос залу на втором шаге. */
export function Cover({ step, still, video, poll }: { step: number; still: string; video: string; poll: { question: string; options: string[] } }) {
  const motion = useStageMotion();
  const [supported] = useState(alphaVideoSupported);
  return (
    <div className="c-s-cover">
      <div className="c-s-cover-art">
        {motion && supported ? <video src={video} poster={still} autoPlay loop muted playsInline aria-hidden="true" /> : <img src={still} alt="" />}
      </div>
      {step >= 1 ? (
        <div className="c-s-poll" role="group" aria-label="Вопрос залу">
          <p className="c-s-poll-q">{poll.question}</p>
          <div className="c-s-poll-opts">
            {poll.options.map((o, i) => (
              <span key={o} className="c-s-poll-opt" style={{ '--i': i } as CSSProperties}>
                {o}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function SummaryArt({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="c-s-summary">
      <img src={src} alt={alt} className="c-s-summary-art" />
    </div>
  );
}

/* ---------- Числовая ось ---------- */

export type Tone = 'accent' | 'theory' | 'white' | 'muted' | 'ok';

export interface AxisDot {
  key: string | number;
  value: number;
  tone?: Tone;
  /** Подпись над точкой (например, z-оценка). */
  label?: ReactNode;
  hidden?: boolean;
}
export interface AxisMark {
  key: string;
  value: number;
  label: ReactNode;
  tone: Tone;
  /** Ряд подписи под осью: 0 или 1, чтобы близкие отметки не налезали. */
  row?: number;
  hidden?: boolean;
}
export interface AxisBand {
  key: string;
  from: number;
  to: number;
  label?: ReactNode;
  tone: Tone;
  hidden?: boolean;
}

/** Доля оси → CSS-позиция с отступом 24 px по краям. */
const at = (frac: number) => `calc(24px + (100% - 48px) * ${Math.min(1, Math.max(0, frac)).toFixed(4)})`;
const span = (frac: number) => `calc((100% - 48px) * ${Math.max(0, frac).toFixed(4)})`;

/**
 * Ось с точками-наблюдениями (одинаковые значения встают столбиком), вертикальными отметками и полосами.
 * Значения за краями прижимаются к краю и подписываются стрелкой.
 */
export function Axis({
  min,
  max,
  dots,
  marks = [],
  bands = [],
  ticks,
  height = 220,
  dot = 18,
  label,
  unit = '',
}: {
  min: number;
  max: number;
  dots: AxisDot[];
  marks?: AxisMark[];
  bands?: AxisBand[];
  ticks: number[];
  height?: number;
  dot?: number;
  label: string;
  unit?: string;
}) {
  // Под осью — подписи делений и ряды подписей отметок (по 26 px на ряд).
  const rows = marks.length ? Math.max(...marks.map((m) => m.row ?? 0)) + 1 : 0;
  const base = height - 40 - rows * 26;
  const frac = (v: number) => (v - min) / (max - min || 1);
  const stack = new Map<number, number>();
  return (
    <div className="c-s-ax" style={{ height }} role="img" aria-label={label}>
      {bands.map((b) => (
        <span
          key={b.key}
          className={`c-s-band c-s-band--${b.tone}` + (b.hidden ? ' is-hidden' : '')}
          style={{ left: at(frac(b.from)), width: span(frac(b.to) - frac(b.from)), top: 8, height: base - 8 }}
        >
          {b.label ? <i>{b.label}</i> : null}
        </span>
      ))}
      <span className="c-s-ax-line" style={{ top: base }} />
      {ticks.map((t) => (
        <span key={t} className="c-s-ax-tick" style={{ left: at(frac(t)), top: base }}>
          {f(t)}
          {unit}
        </span>
      ))}
      {dots.map((d, i) => {
        const key = Math.round(d.value * 1000);
        const level = d.hidden ? 0 : (stack.get(key) ?? 0);
        if (!d.hidden) stack.set(key, level + 1);
        const off = d.value > max ? '→' : d.value < min ? '←' : '';
        return (
          <span
            key={d.key}
            className={`c-s-dot2 c-s-dot2--${d.tone ?? 'accent'}` + (d.hidden ? ' is-hidden' : '')}
            style={{ left: at(frac(d.value)), top: base - (level + 1) * (dot + 4), width: dot, height: dot, '--i': i } as CSSProperties}
          >
            {d.label || off ? (
              <i>
                {off}
                {d.label}
              </i>
            ) : null}
          </span>
        );
      })}
      {marks.map((m) => (
        <span
          key={m.key}
          className={`c-s-mark c-s-mark--${m.tone}` + (m.hidden ? ' is-hidden' : '')}
          style={{ left: at(frac(m.value)), top: 4, height: base + 28 + (m.row ?? 0) * 26 }}
        >
          <i>{m.label}</i>
        </span>
      ))}
    </div>
  );
}

/* ---------- Ряд фишек: перестановки, сортировка, подсветка ---------- */

export interface ChipItem {
  key: string | number;
  value: ReactNode;
  tone?: 'accent' | 'theory' | 'muted' | 'white';
}

/** Фишки стоят в порядке order (ключи). Те, что не в order, спрятаны. Перестановка анимируется. */
export function ChipRow({ items, order, height = 120, size = 56, gaps = [] }: { items: ChipItem[]; order: (string | number)[]; height?: number; size?: number; gaps?: number[] }) {
  const [ref, { w }] = useSize<HTMLDivElement>();
  const gap = 12;
  const chip = Math.min(size, (w - 16 - gap * order.length - gaps.length * 32) / Math.max(1, order.length));
  const total = order.length * (chip + gap) - gap + gaps.length * 32;
  const start = (w - total) / 2;
  const x = (index: number) => start + index * (chip + gap) + gaps.filter((g) => g <= index).length * 32;
  return (
    <div ref={ref} className="c-s-chiprow" style={{ height }}>
      {items.map((item, i) => {
        const index = order.indexOf(item.key);
        const shown = index >= 0;
        return (
          <span
            key={item.key}
            className={`c-s-chip c-s-chip--abs c-s-chip--${item.tone ?? 'accent'}` + (shown ? '' : ' is-hidden')}
            style={
              {
                width: chip,
                height: chip,
                fontSize: chip * 0.4,
                transform: `translate(${shown ? x(index) : x(order.length)}px, ${(height - chip) / 2}px)`,
                '--i': i,
              } as CSSProperties
            }
          >
            {item.value}
          </span>
        );
      })}
    </div>
  );
}

/* ---------- Столбики ---------- */

export function HistBars({
  values,
  labels,
  max,
  format = (v) => f(v),
  highlight = [],
  theory,
  fast = false,
  height = 300,
  label,
}: {
  values: number[];
  labels: ReactNode[];
  max?: number;
  format?: (v: number) => ReactNode;
  highlight?: number[];
  theory?: { value: number; label: string };
  fast?: boolean;
  height?: number;
  label: string;
}) {
  const top = max ?? Math.max(1e-9, ...values);
  return (
    <div className="c-s-hist c-s-hist--plain" style={{ height, gridTemplateColumns: `repeat(${values.length}, 1fr)` }} role="img" aria-label={label}>
      {theory ? (
        <span className="c-s-theory" style={{ bottom: `calc(32px + (100% - 64px) * ${theory.value / top})` }}>
          <b>{theory.label}</b>
        </span>
      ) : null}
      {values.map((v, i) => (
        <div key={i} className="c-s-hist-col">
          <span
            className={'c-s-hist-bar' + (fast ? ' c-s-hist-bar--fast' : '') + (highlight.includes(i) ? ' c-s-hist-bar--hot' : '')}
            style={{ height: `${(Math.min(v, top) / top) * 100}%` }}
          >
            <span className="c-s-hist-num">{format(v)}</span>
          </span>
          <span className="c-s-hist-label">{labels[i]}</span>
        </div>
      ))}
    </div>
  );
}

/** Генератор с зерном: у всех на экране одна и та же «случайная» выборка. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Нормальное число (Бокс — Мюллер). */
export const gauss = (rand: () => number) => Math.sqrt(-2 * Math.log(rand() + 1e-12)) * Math.cos(2 * Math.PI * rand());

/** Ползунок сцены: подпись, текущее значение и сам ползунок. */
export function StageSlider({ label, value, min, max, step = 1, show, onChange }: { label: string; value: number; min: number; max: number; step?: number; show?: ReactNode; onChange: (v: number) => void }) {
  return (
    <label className="c-range c-range--demo c-s-slider">
      <span>
        {label} <output>{show ?? f(value)}</output>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

/** Плавно ведёт число к цели (для автопоказа на шаге): requestAnimationFrame, без движения — сразу. */
export function useTween(target: number, motion: boolean, duration = 900) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useLayoutEffect(() => {
    if (!motion) {
      setValue(target);
      from.current = target;
      return;
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / duration);
      const e = 1 - (1 - t) ** 3;
      const v = a + (target - a) * e;
      from.current = v;
      setValue(v);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, motion, duration]);
  return value;
}
