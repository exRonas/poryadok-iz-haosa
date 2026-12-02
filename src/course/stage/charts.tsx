/** SVG-графики для сцен курсов 2–4: распределение столбиками (с кривой поверх) и линии с полосами и отметками. */
import type { CSSProperties, ReactNode } from 'react';
import { formatStatistic as f } from '../../lib/format';

export type Tone = 'accent' | 'theory' | 'white' | 'muted' | 'ok';
const STROKE: Record<Tone, string> = { accent: '#8290ff', theory: '#ff4fc8', white: '#ffffff', muted: '#4a4a54', ok: '#5fd38d' };

const W = 640;

/** Столбики P(X = k) для k = from…, кривая curve(x) поверх, подсветка hot, заливка столбиков в полосе shade. */
export function DistSvg({
  probs,
  from = 0,
  curve,
  hot = [],
  shade,
  yMax,
  height = 300,
  labelEvery,
  label,
  showValues = false,
  children,
}: {
  probs: readonly number[];
  from?: number;
  curve?: (x: number) => number;
  hot?: number[];
  shade?: { from: number; to: number; label?: string };
  yMax?: number;
  height?: number;
  labelEvery?: number;
  label: string;
  showValues?: boolean;
  children?: ReactNode;
}) {
  const H = height;
  const base = H - 30;
  const top = 20;
  const n = probs.length;
  const slot = (W - 32) / n;
  const peak = yMax ?? Math.max(1e-9, ...probs, ...(curve ? probs.map((_, i) => curve(from + i)) : []));
  const X = (v: number) => 16 + (v - from + 0.5) * slot;
  const Y = (q: number) => base - (Math.min(q, peak) / peak) * (base - top);
  const every = labelEvery ?? Math.max(1, Math.ceil(n / 14));
  let path = '';
  if (curve) {
    for (let s = 0; s <= 200; s += 1) {
      const v = from - 0.5 + (n * s) / 200;
      path += `${s ? 'L' : 'M'}${X(v).toFixed(1)},${Y(curve(v)).toFixed(1)}`;
    }
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="c-ch" role="img" aria-label={label}>
      {shade ? (
        <g>
          <rect x={X(shade.from) - slot / 2} y={top - 8} width={Math.max(0, (shade.to - shade.from + 1) * slot)} height={base - top + 8} className="c-ch-band" />
          {shade.label ? (
            <text x={X((shade.from + shade.to) / 2)} y={top - 12} className="c-ch-bandtext">
              {shade.label}
            </text>
          ) : null}
        </g>
      ) : null}
      {probs.map((q, i) => {
        const k = from + i;
        const h = Math.max(0, base - Y(q));
        const inShade = shade && k >= shade.from && k <= shade.to;
        return (
          <g key={i}>
            <rect
              x={X(k) - slot * 0.4}
              y={base - h}
              width={slot * 0.8}
              height={h}
              rx={Math.min(5, slot * 0.2)}
              className={'c-ch-bar' + (hot.includes(k) ? ' is-hot' : '') + (inShade ? ' is-in' : '')}
            />
            {showValues && q > 0 ? (
              <text x={X(k)} y={base - h - 6} className="c-ch-val">
                {f(Math.round(q * 1000) / 1000)}
              </text>
            ) : null}
          </g>
        );
      })}
      {path ? <path d={path} className="c-ch-curve" /> : null}
      <line x1={8} x2={W - 8} y1={base} y2={base} className="c-ch-axis" />
      {probs.map((_, i) =>
        (from + i) % every === 0 ? (
          <text key={i} x={X(from + i)} y={base + 20} className="c-ch-tick">
            {from + i}
          </text>
        ) : null,
      )}
      {children}
    </svg>
  );
}

export interface Line {
  points: readonly (readonly [number, number])[];
  tone: Tone;
  width?: number;
  dashed?: boolean;
  opacity?: number;
}

/** Линии по точкам, коридор band(x), горизонтальные отметки и точки. logX — логарифмическая ось x. */
export function Plot({
  lines = [],
  xMin,
  xMax,
  yMin,
  yMax,
  xTicks = [],
  yTicks = [],
  hLines = [],
  band,
  dots = [],
  logX = false,
  height = 300,
  label,
  xLabel,
}: {
  lines?: Line[];
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  xTicks?: number[];
  yTicks?: number[];
  hLines?: { y: number; label?: string; tone: Tone }[];
  band?: { lower: (x: number) => number; upper: (x: number) => number; tone?: Tone };
  dots?: { x: number; y: number; tone: Tone; r?: number; label?: string }[];
  logX?: boolean;
  height?: number;
  label: string;
  xLabel?: string;
}) {
  const H = height;
  const padL = 48;
  const padR = 16;
  const top = 14;
  const base = H - 30;
  const tx = (x: number) => (logX ? Math.log10(x) : x);
  const X = (x: number) => padL + ((tx(x) - tx(xMin)) / (tx(xMax) - tx(xMin) || 1)) * (W - padL - padR);
  const Y = (y: number) => base - ((Math.min(yMax, Math.max(yMin, y)) - yMin) / (yMax - yMin || 1)) * (base - top);
  const d = (pts: Line['points']) => pts.map(([a, b], i) => `${i ? 'L' : 'M'}${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join('');
  let bandPath = '';
  if (band) {
    const xs = Array.from({ length: 161 }, (_, i) => (logX ? xMin * (xMax / xMin) ** (i / 160) : xMin + ((xMax - xMin) * i) / 160));
    bandPath =
      xs.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(band.upper(x)).toFixed(1)}`).join('') +
      [...xs].reverse().map((x) => `L${X(x).toFixed(1)},${Y(band.lower(x)).toFixed(1)}`).join('') +
      'Z';
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="c-ch" role="img" aria-label={label}>
      {yTicks.map((t) => (
        <g key={`y${t}`}>
          <line x1={padL} x2={W - padR} y1={Y(t)} y2={Y(t)} className="c-ch-grid" />
          <text x={padL - 8} y={Y(t) + 4} className="c-ch-tick c-ch-tick--y">
            {f(t)}
          </text>
        </g>
      ))}
      {bandPath ? <path d={bandPath} className={`c-ch-area c-ch-area--${band?.tone ?? 'theory'}`} /> : null}
      {hLines.map((h, i) => (
        <g key={`h${i}`}>
          <line x1={padL} x2={W - padR} y1={Y(h.y)} y2={Y(h.y)} stroke={STROKE[h.tone]} strokeWidth={2} strokeDasharray="6 5" />
          {h.label ? (
            <text x={W - padR - 4} y={Y(h.y) - 6} className="c-ch-hlabel" fill={STROKE[h.tone]}>
              {h.label}
            </text>
          ) : null}
        </g>
      ))}
      <line x1={padL} x2={W - padR} y1={base} y2={base} className="c-ch-axis" />
      {xTicks.map((t) => (
        <text key={`x${t}`} x={X(t)} y={base + 20} className="c-ch-tick">
          {f(t)}
        </text>
      ))}
      {xLabel ? (
        <text x={W - padR} y={H - 2} className="c-ch-tick c-ch-tick--end">
          {xLabel}
        </text>
      ) : null}
      {lines.map((l, i) => (
        <path
          key={`l${i}`}
          d={d(l.points)}
          fill="none"
          stroke={STROKE[l.tone]}
          strokeWidth={l.width ?? 2.5}
          strokeDasharray={l.dashed ? '6 5' : undefined}
          strokeLinejoin="round"
          opacity={l.opacity ?? 1}
        />
      ))}
      {dots.map((p, i) => (
        <g key={`d${i}`} className="c-ch-dot" style={{ transform: `translate(${X(p.x)}px, ${Y(p.y)}px)` } as CSSProperties}>
          <circle r={p.r ?? 7} fill={STROKE[p.tone]} />
          {p.label ? (
            <text y={-14} className="c-ch-val" fill={STROKE[p.tone]}>
              {p.label}
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}

/** Ряд фишек 0/1 (или любых значений) — для серий бросков и индикаторов. */
export function Bits({ values, render = (v) => String(v), hotWhen = (v) => v === 1, size = 34 }: { values: readonly number[]; render?: (v: number) => string; hotWhen?: (v: number) => boolean; size?: number }) {
  return (
    <span className="c-bits">
      {values.map((v, i) => (
        <span key={i} className={'c-bit' + (hotWhen(v) ? ' is-on' : '')} style={{ width: size, height: size, fontSize: size * 0.5, '--i': i } as CSSProperties}>
          {render(v)}
        </span>
      ))}
    </span>
  );
}
