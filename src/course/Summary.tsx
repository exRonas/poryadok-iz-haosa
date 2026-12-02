/**
 * Итог курса в виде показа: заставка с прогрессом по урокам, шпаргалка формул,
 * итоговые вопросы (слайд на вопрос: ответ → разбор), результат и переходы.
 */
import { createContext, type CSSProperties, useContext, useMemo, useState } from 'react';
import type { StorageLike } from '../lib/study';
import { Syllabus } from './Lesson';
import { type LessonRecord, readRecord, writeRecord } from './progress';
import { lessonHash, summaryHash } from './routing';
import { COURSES } from './courses';
import { Card, CoverTitle, Num } from './stage/kit';
import { AnswerSlide } from './stage/lessonScenes';
import { type SceneDef, Stage, useStageNav } from './stage/Stage';
import { usePlayerTop } from './stage/usePlayerTop';
import type { CourseDef } from './types';
import { restoreSummary, type SummaryState } from './widgets/state';

interface SummaryValue {
  course: CourseDef;
  storage: StorageLike | null;
  state: SummaryState;
  answer: (index: number, option: number) => void;
}

export function Summary({ course, storage, onSaved }: { course: CourseDef; storage: StorageLike | null; onSaved: (ok: boolean) => void }) {
  const key = `${course.id}/summary`;
  const top = usePlayerTop();
  const [record, setRecord] = useState<LessonRecord>(() => {
    const saved = readRecord(storage, key);
    return { ...saved, state: restoreSummary(saved.state, course.summaryQuestions.length) };
  });
  const state = record.state as SummaryState;
  const questions = course.summaryQuestions;

  const answer = (index: number, option: number) => {
    if (state.checked[index]) return;
    const next: SummaryState = {
      answers: state.answers.map((a, i) => (i === index ? option : a)),
      checked: state.checked.map((c, i) => (i === index ? true : c)),
    };
    const allRight = questions.every((q, i) => next.checked[i] && next.answers[i] === q.correct);
    const nextRecord = { ...record, state: next, done: record.done || allRight };
    setRecord(nextRecord);
    onSaved(writeRecord(storage, key, nextRecord));
  };

  const value: SummaryValue = { course, storage, state, answer };
  const scenes = useMemo(() => summaryScenes(course), [course]);
  const index = COURSES.indexOf(course);
  const nextCourse = COURSES[index + 1];

  return (
    <section className="c-player" style={{ top }} aria-label={`Итог курса ${course.number}`}>
      <Value.Provider value={value}>
        <Stage
          scenes={scenes}
          label={`Итог курса «${course.title}»`}
          resumeKey={key}
          panels={[
            {
              id: 'course',
              label: course.id === 'final' ? 'Финальный тест' : `Курс ${course.number} · итог`,
              content: (
                <div className="c-panel-course">
                  <a className="c-panel-back" href="#study">
                    ← Карта знаний
                  </a>
                  <Syllabus course={course} current="summary" storage={storage} />
                </div>
              ),
            },
          ]}
          finish={
            course.id === 'final'
              ? { label: 'На карту знаний →', onClick: () => (window.location.hash = '#study') }
              : nextCourse
                ? { label: `Курс ${nextCourse.number}: ${nextCourse.title} →`, onClick: () => (window.location.hash = lessonHash(nextCourse, nextCourse.lessons[0])) }
                : { label: 'Финальный тест →', onClick: () => (window.location.hash = '#study/final') }
          }
        />
      </Value.Provider>
    </section>
  );
}

const Value = createContext<SummaryValue | null>(null);
const useSummary = () => useContext(Value)!;

function ProgressView() {
  const { course, storage } = useSummary();
  if (course.id === 'final') {
    return (
      <div className="c-x-cards">
        {COURSES.map((c, i) => {
          const done = c.lessons.filter((lesson) => readRecord(storage, `${c.id}/${lesson.id}`).done).length;
          return (
            <a key={c.id} className={'c-x-card c-sum-lesson' + (done === c.lessons.length ? ' is-done' : '')} href={summaryHash(c)} style={{ '--i': i } as CSSProperties}>
              <b>
                {done === c.lessons.length ? '✓ ' : ''}Курс {c.number}
              </b>
              <span>
                {c.title} · {done}/{c.lessons.length}
              </span>
            </a>
          );
        })}
      </div>
    );
  }
  return (
    <div className="c-x-cards">
      {course.lessons.map((lesson, i) => {
        const done = readRecord(storage, `${course.id}/${lesson.id}`).done;
        return (
          <a key={lesson.id} className={'c-x-card c-sum-lesson' + (done ? ' is-done' : '')} href={lessonHash(course, lesson)} style={{ '--i': i } as CSSProperties}>
            <b>
              {done ? '✓ ' : ''}Урок {lesson.number}
            </b>
            <span>{lesson.title}</span>
          </a>
        );
      })}
    </div>
  );
}

function SheetView() {
  const { course } = useSummary();
  return (
    <dl className="c-cheatsheet c-sum-sheet">
      {(course.cheatsheet ?? []).map((item, i) => (
        <div key={item.label} style={{ '--i': i } as CSSProperties}>
          <dt>{item.label}</dt>
          <dd>{item.formula}</dd>
        </div>
      ))}
    </dl>
  );
}

function makeQuestion(i: number) {
  return function SummaryQuestion() {
    const { course, state, answer } = useSummary();
    const nav = useStageNav();
    return (
      <div className="c-s-qslide">
        <ol className="c-practice-dots" aria-label="Итоговые вопросы">
          {course.summaryQuestions.map((q, k) => {
            const st = state.checked[k] ? (state.answers[k] === q.correct ? ' is-ok' : ' is-bad') : '';
            return (
              <li key={k}>
                <button type="button" className={'c-practice-dot' + st + (k === i ? ' is-current' : '')} onClick={() => nav.goScene(`q-${k}`)}>
                  <span className="visually-hidden">Вопрос {k + 1}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <AnswerSlide question={course.summaryQuestions[i]} chosen={state.checked[i] ? state.answers[i] : null} onAnswer={(k) => answer(i, k)} />
      </div>
    );
  };
}

function ResultView() {
  const { course, state } = useSummary();
  const right = course.summaryQuestions.filter((q, i) => state.checked[i] && state.answers[i] === q.correct).length;
  const n = course.summaryQuestions.length;
  return (
    <div className="c-s-score">
      <p className="c-practice-score">
        <b>{right}</b> из {n}
      </p>
      <p className="c-s-score-text">итоговых вопросов верно</p>
      <div className="c-actions">
        {course.experiments.map((e) => (
          <a key={e.hash} className="c-btn c-btn--ghost c-btn--small" href={e.hash}>
            Эксперимент «{e.label}»
          </a>
        ))}
        <a className="c-btn c-btn--ghost c-btn--small" href="#study">
          Все курсы
        </a>
      </div>
    </div>
  );
}

function summaryScenes(course: CourseDef): SceneDef[] {
  return [
    {
      id: 'cover',
      chapter: 'Повторение',
      title: 'Итог',
      beats: [
        course.id === 'final' ? (
          <CoverTitle compact main="Финальный" accent="тест" lead={`${course.summaryQuestions.length} вопросов из всех четырёх курсов. Сначала — общая шпаргалка.`} />
        ) : (
          <CoverTitle compact main={`Курс ${course.number}`} accent={course.title} lead="Повторим главное, проверим себя на итоговых вопросах и выберем, куда дальше." />
        ),
      ],
      View: ProgressView,
    },
    {
      id: 'sheet',
      chapter: 'Повторение',
      title: 'Шпаргалка',
      layout: 'wide',
      beats: [<>Главные формулы курса — по одной на урок.</>],
      View: SheetView,
    },
    ...course.summaryQuestions.map(
      (_, i): SceneDef => ({
        id: `q-${i}`,
        chapter: 'Проверка',
        title: `Вопрос ${i + 1}`,
        layout: 'wide',
        bare: true,
        beats: [<>Итоговый вопрос {i + 1}</>],
        View: makeQuestion(i),
      }),
    ),
    {
      id: 'result',
      chapter: 'Дальше',
      title: 'Результат',
      beats: [
        <Card title="Дальше">
          Закрепите материал в больших экспериментах — там больше параметров и данных. <Num>→</Num>
        </Card>,
      ],
      View: ResultView,
    },
  ];
}
