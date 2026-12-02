/**
 * Вписывает содержимое в отведённую высоту: если оно выше блока, уменьшает его целиком (transform: scale),
 * а не показывает прокрутку. Ширина не меняется — уменьшенное содержимое стоит по центру.
 */
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';

export function FitBox({ children, align = 'center', className = '' }: { children: ReactNode; align?: 'center' | 'start'; className?: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const fit = () => {
      // scrollHeight не зависит от transform, поэтому подгонка не зацикливается.
      const need = i.scrollHeight;
      const room = o.clientHeight;
      const next = room > 0 && need > room + 1 ? Math.max(0.35, room / need) : 1;
      setScale((prev) => (Math.abs(prev - next) > 0.005 ? next : prev));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={outer} className={`c-fit c-fit--${align} ${className}`}>
      <div ref={inner} className="c-fit-inner" style={scale < 1 ? { transform: `scale(${scale})` } : undefined}>
        {children}
      </div>
    </div>
  );
}
