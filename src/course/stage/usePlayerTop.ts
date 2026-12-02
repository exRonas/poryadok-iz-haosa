/**
 * Плеер (урок или итог курса) занимает окно под верхней полосой сайта, а страница не прокручивается.
 * Возвращает отступ сверху — низ верхней полосы.
 */
import { useLayoutEffect, useState } from 'react';

export function usePlayerTop(): number {
  const [top, setTop] = useState(72);
  useLayoutEffect(() => {
    const measure = () => setTop(Math.round(document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 72));
    window.scrollTo({ top: 0 });
    measure();
    const root = document.documentElement;
    root.classList.add('c-player-open');
    window.addEventListener('resize', measure);
    const timer = window.setTimeout(() => {
      measure();
      document.querySelector<HTMLElement>('.c-player .c-stage')?.focus({ preventScroll: true });
    }, 60);
    return () => {
      root.classList.remove('c-player-open');
      window.removeEventListener('resize', measure);
      window.clearTimeout(timer);
    };
  }, []);
  return top;
}
