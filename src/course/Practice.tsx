/**
 * Тренировка: вопросы по одному, точки прогресса, итог и повтор.
 * Варианты перемешиваются (детерминированно по номеру вопроса и попытке); ответы хранятся в localStorage.
 * Хук usePractice используют и блок тренировки, и слайды вопросов в уроке-сценах.
 */
import { useMemo, useState } from 'react';
import type { StorageLike } from '../lib/study';
import type { QuizQuestion } from './math';
import { PREFIX } from './progress';
import { Quiz } from './Quiz';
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

function read(storage: StorageLike | null, key: string, n: number): PracticeRecord {
  if (!storage) return fresh(n);
  try {
    const raw = JSON.parse(storage.getItem(PREFIX + key) ?? 'null') as Partial<PracticeRecord> | null;
    if (!raw || !Array.isArray(raw.answers) || raw.answers.length !== n) return fresh(n);
    const int = (v: unknown, max: number) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < max ? v : null);
    return {
      round: int(raw.round, 1e6) ?? 0,
      index: int(raw.index, n) ?? 0,
      answers: raw.answers.map((a) => int(a, 6)),
      checked: Array.from({ length: n }, (_, i) => raw.checked?.[i] === true),
      first: Array.from({ length: n }, (_, i) => (typeof raw.first?.[i] === 'boolean' ? raw.first[i] : null)),
      finished: raw.finished === true,
    };
  } catch {
    return fresh(n);
  }
}

export function usePractice(questions: readonly QuizQuestion[], storage: StorageLike | null, storageKey: string) {
  const n = questions.length;
  const [record, setRecord] = useState(() => read(storage, storageKey, n));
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

export function Practice({ questions, storage, storageKey }: { questions: readonly QuizQuestion[]; storage: StorageLike | null; storageKey: string }) {
  const n = questions.length;
  const { record, deck, score, set, pick, check, reset } = usePractice(questions, storage, storageKey);
  const i = record.index;

  return (
    <section className="c-practice" aria-labelledby="practice-title">
      <div className="c-practice-head">
        <h3 className="c-practice-title" id="practice-title">
          Тренировка
        </h3>
        <p className="c-practice-count">{record.finished ? `Готово: ${score} из ${n} с первой попытки` : `Вопрос ${i + 1} из ${n}`}</p>
        <PracticeDots first={record.first} current={record.finished ? null : i} onPick={(k) => set({ index: k, finished: false })} />
      </div>

      {record.finished ? (
        <div className="c-practice-result" role="status">
          <p className="c-practice-score">
            <b>{score}</b> из {n}
          </p>
          <p>{verdictText(score, n)}</p>
          <button type="button" className="c-btn c-btn--small" onClick={reset}>
            Пройти заново
          </button>
        </div>
      ) : (
        <>
          <Quiz key={`${record.round}-${i}`} question={deck[i]} option={record.answers[i]} checked={record.checked[i]} onPick={(o) => pick(i, o)} onCheck={() => check(i)} emptyHint="" />
          <div className="c-actions c-practice-nav">
            <button type="button" className="c-btn c-btn--ghost c-btn--small" disabled={i === 0} onClick={() => set({ index: i - 1 })}>
              ← Назад
            </button>
            <button
              type="button"
              className="c-btn c-btn--small"
              disabled={!record.checked[i]}
              onClick={() => (i < n - 1 ? set({ index: i + 1 }) : set({ finished: true }))}
            >
              {i < n - 1 ? 'Следующий вопрос →' : 'Итог тренировки'}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
