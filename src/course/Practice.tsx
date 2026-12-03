/**
 * Тренировка: хранение ответов, перемешивание вариантов и точки прогресса.
 * Варианты перемешиваются (детерминированно по номеру вопроса и попытке); ответы хранятся в localStorage.
 * Используется слайдами вопросов в уроке-сценах.
 */
import { useMemo, useState } from 'react';
import type { StorageLike } from '../lib/study';
import type { QuizQuestion } from './math';
import { PREFIX } from './progress';
import { shuffleQuestion } from './shuffle';

export interface PracticeRecord {
  round: number;
  index: number;
  answers: (number | null)[];
  checked: boolean[];
  /** Результат первой проверки: верно / неверно / ещё не проверяли. */
  first: (boolean | null)[];
  finished: boolean;
}

const fresh = (n: number, round = 0): PracticeRecord => ({
  round,
  index: 0,
  answers: Array(n).fill(null),
  checked: Array(n).fill(false),
  first: Array(n).fill(null),
  finished: false,
});

export function readPractice(storage: StorageLike | null, key: string, n: number): PracticeRecord {
  if (!storage) return fresh(n);
  try {
    const raw = JSON.parse(storage.getItem(PREFIX + key) ?? 'null') as Partial<PracticeRecord> | null;
    // Сохранённая тренировка короче — в конец добавились новые вопросы: старые ответы остаются, новые пустые.
    if (!raw || !Array.isArray(raw.answers) || raw.answers.length > n) return fresh(n);
    const grown = raw.answers.length < n;
    const int = (v: unknown, max: number) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < max ? v : null);
    return {
      round: int(raw.round, 1e6) ?? 0,
      index: int(raw.index, n) ?? 0,
      answers: Array.from({ length: n }, (_, i) => int(raw.answers?.[i], 6)),
      checked: Array.from({ length: n }, (_, i) => raw.checked?.[i] === true),
      first: Array.from({ length: n }, (_, i) => (typeof raw.first?.[i] === 'boolean' ? raw.first[i] : null)),
      finished: raw.finished === true && !grown,
    };
  } catch {
    return fresh(n);
  }
}

export function usePractice(questions: readonly QuizQuestion[], storage: StorageLike | null, storageKey: string) {
  const n = questions.length;
  const [record, setRecord] = useState(() => readPractice(storage, storageKey, n));
  const save = (next: PracticeRecord) => {
    setRecord(next);
    try {
      storage?.setItem(PREFIX + storageKey, JSON.stringify(next));
    } catch {
      /* не сохранится — тренировка всё равно работает */
    }
  };
  const deck = useMemo(() => questions.map((question, i) => shuffleQuestion(question, (record.round + 1) * 7919 + i * 104729)), [questions, record.round]);
  const score = record.first.filter((v) => v === true).length;
  return {
    record,
    deck,
    score,
    set: (changes: Partial<PracticeRecord>) => save({ ...record, ...changes }),
    pick: (i: number, option: number) => {
      const answers = [...record.answers];
      const checked = [...record.checked];
      answers[i] = option;
      checked[i] = false;
      save({ ...record, answers, checked });
    },
    check: (i: number) => {
      const checked = [...record.checked];
      const first = [...record.first];
      checked[i] = true;
      if (first[i] === null) first[i] = record.answers[i] === deck[i].correct;
      save({ ...record, checked, first });
    },
    /** Выбор варианта сразу засчитывается: в слайдах вопрос → ответ → разбор без отдельной кнопки «Проверить». */
    answer: (i: number, option: number) => {
      if (record.checked[i]) return;
      const answers = [...record.answers];
      const checked = [...record.checked];
      const first = [...record.first];
      answers[i] = option;
      checked[i] = true;
      if (first[i] === null) first[i] = option === deck[i].correct;
      save({ ...record, answers, checked, first });
    },
    reset: () => save(fresh(n, record.round + 1)),
  };
}

export const verdictText = (score: number, n: number) =>
  score === n
    ? 'Всё верно с первой попытки. Можно идти дальше.'
    : score >= n - 2
      ? 'Почти всё. Вопросы с красными точками стоит открыть и перечитать разбор.'
      : 'Стоит вернуться к лекции: откройте вопросы с красными точками и прочитайте разбор.';

/** Точки прогресса: зелёная — верно с первой попытки, красная — была ошибка. */
export function PracticeDots({ first, current, onPick }: { first: (boolean | null)[]; current: number | null; onPick: (k: number) => void }) {
  return (
    <ol className="c-practice-dots" aria-label="Вопросы тренировки">
      {first.map((v, k) => {
        const state = v === true ? 'ok' : v === false ? 'bad' : '';
        return (
          <li key={k}>
            <button
              type="button"
              className={'c-practice-dot' + (state ? ` is-${state}` : '') + (k === current ? ' is-current' : '')}
              aria-current={k === current ? 'step' : undefined}
              onClick={() => onPick(k)}
            >
              <span className="visually-hidden">
                Вопрос {k + 1}
                {state === 'ok' ? ': верно' : state === 'bad' ? ': была ошибка' : ''}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
