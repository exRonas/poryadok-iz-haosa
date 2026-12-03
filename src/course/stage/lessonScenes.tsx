/**
 * Сцены урока после лекции: Опыт (виджет урока), Проверь себя (вопрос по опыту, тренировка по слайду на вопрос, итог)
 * и Дальше (формула, переходы, материалы). Состояние урока приходит через LessonStageContext.
 */
import { createContext, type CSSProperties, useContext, useState } from 'react';
import { lessonPractice } from '../extraQuizzes';
import type { QuizQuestion } from '../math';
import { PracticeDots, type usePractice, verdictText } from '../Practice';
import type { LessonRecord } from '../progress';
import type { CourseDef, LessonDef } from '../types';
import { Card, Num } from './kit';
import { type SceneDef, useStageNav } from './Stage';

export const CHAPTERS = ['Лекция', 'Опыт', 'Проверь себя', 'Дальше'] as const;
const [, LAB, CHECK, NEXT] = CHAPTERS;

export interface LessonStageValue {
  course: CourseDef;
  lesson: LessonDef;
  record: LessonRecord;
  question: QuizQuestion | null;
  changeState: (state: unknown) => void;
  answerMain: (option: number) => void;
  practice: ReturnType<typeof usePractice> | null;
  nextHref: string;
  nextLabel: string;
}

export const LessonStageContext = createContext<LessonStageValue | null>(null);
const useLesson = () => useContext(LessonStageContext)!;

/* ---------- Опыт ---------- */

function LabView() {
  const { lesson, record, changeState } = useLesson();
  const Widget = lesson.Widget;
  return (
    <div className="c-s-lab">
      <Widget state={record.state} onChange={changeState} />
    </div>
  );
}

/* ---------- Вопрос по опыту ---------- */

function MainQuestionView() {
  const { question, record, answerMain } = useLesson();
  const nav = useStageNav();
  if (!question) {
    return (
      <div className="c-s-empty">
        <p>Вопрос строится по вашим данным, а опыт ещё не проведён.</p>
        <button type="button" className="c-btn" onClick={() => nav.goChapter(LAB)}>
          ← К опыту
        </button>
      </div>
    );
  }
  return (
    <div className="c-s-qslide">
      <AnswerSlide question={question} chosen={record.checked ? record.option : null} onAnswer={answerMain} />
      {record.done ? <p className="c-s-done">Урок отмечен пройденным</p> : null}
    </div>
  );
}

/**
 * Вопрос → ответ → разбор. Нажатие на вариант сразу засчитывается: подсвечиваются верный и выбранный,
 * ниже — объяснение. Дальше — стрелкой или кнопкой «Дальше», лишних шагов нет.
 */
export function AnswerSlide({ question, chosen, onAnswer }: { question: QuizQuestion; chosen: number | null; onAnswer: (option: number) => void }) {
  const answered = chosen !== null;
  const right = chosen === question.correct;
  if (question.numeric) return <NumericSlide question={question} chosen={chosen} onAnswer={onAnswer} />;
  return (
    <>
      <p className="c-s-qtext">{question.text}</p>
      <div className="c-s-opts" role="radiogroup" aria-label="Варианты ответа">
        {question.options.map((text, k) => {
          const state = answered && k === question.correct ? 'ok' : answered && k === chosen ? 'bad' : '';
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={chosen === k}
              disabled={answered}
              className={'c-s-opt' + (chosen === k ? ' is-chosen' : '') + (state ? ` is-${state}` : '') + (answered && !state ? ' is-dim' : '')}
              style={{ '--i': k } as CSSProperties}
              onClick={() => onAnswer(k)}
            >
              <span className="c-s-opt-mark" aria-hidden="true">
                {'АБВГ'[k]}
              </span>
              {text}
            </button>
          );
        })}
      </div>
      {answered ? (
        <div className={'c-verdict ' + (right ? 'c-verdict--ok' : 'c-verdict--bad')} role="status">
          <strong>{right ? 'Верно' : `Неверно. Правильный ответ: ${question.options[question.correct]}`}</strong>
          <p>{question.explanation}</p>
        </div>
      ) : (
        <p className="c-s-qhint">Выберите вариант — сразу появится разбор.</p>
      )}
    </>
  );
}

/** Задача с вводом числа. Ответ записывается как индекс: верный вариант или любой другой — так работает общий счёт тренировки. */
function NumericSlide({ question, chosen, onAnswer }: { question: QuizQuestion; chosen: number | null; onAnswer: (option: number) => void }) {
  const [text, setText] = useState('');
  const num = question.numeric!;
  const answered = chosen !== null;
  const right = chosen === question.correct;
  const value = Number(text.replace(',', '.').replace(/\s/g, ''));
  const valid = text.trim() !== '' && Number.isFinite(value);
  const submit = () => {
    if (!valid || answered) return;
    const ok = Math.abs(value - num.answer) <= num.tolerance;
    onAnswer(ok ? question.correct : (question.correct + 1) % question.options.length);
  };
  return (
    <>
      <p className="c-s-qtext">{question.text}</p>
      <div className="c-s-numeric">
        <input
          type="text"
          inputMode="decimal"
          className="c-s-numeric-input"
          placeholder="Ваш ответ"
          aria-label="Ответ числом"
          value={answered && !text ? '' : text}
          disabled={answered}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
          }}
        />
        {num.unit ? <span className="c-s-numeric-unit">{num.unit}</span> : null}
        {!answered ? (
          <button type="button" className="c-btn" disabled={!valid} onClick={submit}>
            Проверить
          </button>
        ) : null}
      </div>
      {answered ? (
        <div className={'c-verdict ' + (right ? 'c-verdict--ok' : 'c-verdict--bad')} role="status">
          <strong>{right ? 'Верно' : `Неверно. Правильный ответ: ${question.options[question.correct]}`}</strong>
          <p>{question.explanation}</p>
        </div>
      ) : (
        <p className="c-s-qhint">Введите число (дробь — через запятую) и нажмите Enter.</p>
      )}
    </>
  );
}

/* ---------- Тренировка: слайд на вопрос ---------- */

function makeSlide(i: number) {
  return function PracticeSlide() {
    const { practice } = useLesson();
    const nav = useStageNav();
    if (!practice) return null;
    const { record, deck, answer } = practice;
    return (
      <div className="c-s-qslide">
        <PracticeDots first={record.first} current={i} onPick={(k) => nav.goScene(`practice-${k}`)} />
        <AnswerSlide key={record.round} question={deck[i]} chosen={record.checked[i] ? record.answers[i] : null} onAnswer={(k) => answer(i, k)} />
      </div>
    );
  };
}

/* ---------- Итог тренировки ---------- */

function ScoreView() {
  const { practice } = useLesson();
  const nav = useStageNav();
  if (!practice) return null;
  const { record, score, reset } = practice;
  const n = record.first.length;
  const wrong = record.first.map((v, k) => (v === false ? k : -1)).filter((k) => k >= 0);
  const open = record.first.map((v, k) => (v === null ? k : -1)).filter((k) => k >= 0);
  return (
    <div className="c-s-score">
      <p className="c-practice-score">
        <b>{score}</b> из {n}
      </p>
      <p className="c-s-score-text">верно с первой попытки</p>
      <PracticeDots first={record.first} current={null} onPick={(k) => nav.goScene(`practice-${k}`)} />
      <p>{open.length ? `Без ответа — ${open.length}: сначала ответьте на них, потом посмотрите итог.` : verdictText(score, n)}</p>
      <div className="c-actions">
        {open.length ? (
          <button type="button" className="c-btn c-btn--small" onClick={() => nav.goScene(`practice-${open[0]}`)}>
            Ответить на оставшиеся → вопрос {open[0] + 1}
          </button>
        ) : null}
        {wrong.slice(0, 4).map((k) => (
          <button key={k} type="button" className="c-btn c-btn--ghost c-btn--small" onClick={() => nav.goScene(`practice-${k}`, 1)}>
            Разбор вопроса {k + 1}
          </button>
        ))}
        <button
          type="button"
          className="c-btn c-btn--small"
          onClick={() => {
            reset();
            nav.goScene('practice-0');
          }}
        >
          Пройти заново
        </button>
      </div>
    </div>
  );
}

/* ---------- Дальше ---------- */

function NextView() {
  const { lesson } = useLesson();
  const nav = useStageNav();
  return (
    <div className="c-s-next">
      <a className="c-s-next-link" href={lesson.experiment.hash}>
        <span className="c-s-next-kicker">Большой эксперимент</span>
        <span>«{lesson.experiment.label}» — больше параметров, анимация и таблицы</span>
      </a>
      <button type="button" className="c-s-next-link" onClick={() => nav.openPanel('text')}>
        <span className="c-s-next-kicker">Перечитать</span>
        <span>Конспект лекции текстом и материалы по теме</span>
      </button>
    </div>
  );
}

function FormulaBeat() {
  const { lesson } = useLesson();
  return (
    <Card title="Главная формула урока">
      <span className="c-formula c-s-formula">{lesson.formula}</span>
    </Card>
  );
}

function StatusBeat() {
  const { record, practice } = useLesson();
  return (
    <Card title={record.done ? 'Урок пройден' : 'Урок ещё не отмечен'}>
      {record.done ? 'Вопрос по опыту решён верно.' : 'Ответьте верно на вопрос по опыту — урок отметится в содержании курса.'}
      {practice ? (
        <>
          {' '}
          Тренировка: <Num>{practice.score} из {practice.record.first.length}</Num>.
        </>
      ) : null}
    </Card>
  );
}

/* ---------- Сборка ---------- */

const cache = new WeakMap<LessonDef, SceneDef[]>();

/** Сцены после лекции. Кэшируются по уроку: компоненты слайдов должны быть стабильными, иначе React пересоздаёт их на каждом рендере. */
export function lessonTail(lesson: LessonDef): SceneDef[] {
  const cached = cache.get(lesson);
  if (cached) return cached;
  const scenes = buildTail(lesson);
  cache.set(lesson, scenes);
  return scenes;
}

function buildTail(lesson: LessonDef): SceneDef[] {
  const practice = lessonPractice(lesson);
  return [
    {
      id: 'lab',
      chapter: LAB,
      title: 'Своими руками',
      layout: 'wide',
      beats: [<>{lesson.hint}</>],
      notes: <p>Проведите опыт вместе с залом: пусть называют, что ожидают увидеть, до того как нажать кнопку.</p>,
      View: LabView,
    },
    {
      id: 'main-question',
      chapter: CHECK,
      title: 'Вопрос по опыту',
      layout: 'wide',
      beats: [<>Вопрос строится по вашим данным из опыта — у каждого свои числа.</>],
      View: MainQuestionView,
    },
    ...practice.map(
      (_, i): SceneDef => ({
        id: `practice-${i}`,
        chapter: CHECK,
        title: `Вопрос ${i + 1}`,
        layout: 'wide',
        bare: true,
        beats: [
          <>
            Тренировка · вопрос {i + 1} из {practice.length}
          </>,
        ],
        notes: <p>Дайте залу 20–30 секунд, проголосуйте руками за варианты А–Г, затем нажмите вариант большинства — появится разбор.</p>,
        View: makeSlide(i),
      }),
    ),
    ...(practice.length
      ? [
          {
            id: 'score',
            chapter: CHECK,
            title: 'Итог тренировки',
            beats: [<>Итог тренировки. Красные точки — вопросы, к которым стоит вернуться.</>],
            View: ScoreView,
          } satisfies SceneDef,
        ]
      : []),
    {
      id: 'next',
      chapter: NEXT,
      title: 'Итог урока',
      beats: [<FormulaBeat />, <StatusBeat />],
      View: NextView,
    },
  ];
}
