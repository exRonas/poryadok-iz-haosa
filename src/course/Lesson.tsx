import { useLayoutEffect, useMemo, useState } from 'react';
import type { StorageLike } from '../lib/study';
import { usePractice } from './Practice';
import { GenericLectureStage } from './stage/generic';
import { LessonStageContext, type LessonStageValue, lessonTail } from './stage/lessonScenes';
import { type LessonRecord, readRecord, writeRecord } from './progress';
import { answerResetNeeded, lessonHash, summaryHash } from './routing';
import type { CourseDef, LectureSection, LessonDef } from './types';

/** Лекция: разделы по порядку, у каждого — текст, мини-опыт, пример и типичная ошибка. */
function Lecture({ sections }: { sections: LectureSection[] }) {
  return (
    <div className="c-lecture">
      <nav className="c-lecture-toc" aria-label="Разделы лекции">
        <ol>
          {sections.map((section, i) => (
            <li key={i}>
              <a href={`#lecture-${i + 1}`} onClick={(event) => { event.preventDefault(); scrollTo(`lecture-${i + 1}`); }}>
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {sections.map((section, i) => (
        <section key={i} id={`lecture-${i + 1}`} className="c-lecture-part" aria-labelledby={`lecture-${i + 1}-title`}>
          <h3 className="c-lecture-title" id={`lecture-${i + 1}-title`}>
            <span className="c-lecture-num">{i + 1}</span>
            {section.title}
          </h3>
          <div className="c-prose">{section.body}</div>
          {section.demo ? (
            <div className="c-demo">
              <p className="c-lecture-label">Попробуйте</p>
              {section.demo}
            </div>
          ) : null}
          {section.example ? (
            <div className="c-example">
              <p className="c-lecture-label">Пример</p>
              <div className="c-prose">{section.example}</div>
            </div>
          ) : null}
          {section.pitfall ? (
            <div className="c-pitfall">
              <p className="c-lecture-label">Частая ошибка</p>
              <div className="c-prose">{section.pitfall}</div>
            </div>
          ) : null}
        </section>
      ))}
    </div>
  );
}

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

function FormulaBox({ lesson }: { lesson: LessonDef }) {
  return (
    <div className="c-formula-box">
      <p className="c-lecture-label">Главная формула урока</p>
      <div className="c-formula" role="math" aria-label="Главная формула урока">
        {lesson.formula}
      </div>
      {lesson.legend ? (
        <dl className="c-legend">
          {lesson.legend.map((item, i) => (
            <div key={i}>
              <dt>{item.sign}</dt>
              <dd>{item.meaning}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}

function ReadingList({ lesson }: { lesson: LessonDef }) {
  if (!lesson.reading) return null;
  return (
    <div className="c-reading">
      <p className="c-lecture-label">Материалы по теме</p>
      <ul>
        {lesson.reading.map((item) => (
          <li key={item.title}>
            <span className="c-reading-kind">{item.kind}</span>
            <span>
              {item.href ? (
                <a href={item.href} target="_blank" rel="noreferrer">
                  {item.title}
                </a>
              ) : (
                <b>{item.title}</b>
              )}
              <span className="c-reading-source"> — {item.source}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Syllabus({ course, current, storage }: { course: CourseDef; current: string; storage: StorageLike | null }) {
  return (
    <nav className="c-syllabus" aria-label={`Содержание курса «${course.title}»`}>
      <p className="c-eyebrow">Курс {course.number}</p>
      <p className="c-syllabus-title">{course.title}</p>
      <ol>
        {course.lessons.map((item) => {
          const done = readRecord(storage, `${course.id}/${item.id}`).done;
          return (
            <li key={item.id}>
              <a href={lessonHash(course, item)} aria-current={item.id === current ? 'page' : undefined}>
                <span className={'c-syllabus-mark' + (done ? ' c-syllabus-mark--done' : '')} aria-hidden="true">
                  {done ? '✓' : item.number}
                </span>
                <span>
                  {item.title}
                  {done ? <span className="visually-hidden"> — пройден</span> : null}
                </span>
              </a>
            </li>
          );
        })}
        <li>
          <a href={summaryHash(course)} aria-current={current === 'summary' ? 'page' : undefined}>
            <span className="c-syllabus-mark" aria-hidden="true">
              ★
            </span>
            <span>Итог курса</span>
          </a>
        </li>
      </ol>
    </nav>
  );
}

export function Lesson({
  course,
  lesson,
  storage,
  onSaved,
}: {
  course: CourseDef;
  lesson: LessonDef;
  storage: StorageLike | null;
  onSaved: (ok: boolean) => void;
}) {
  const key = `${course.id}/${lesson.id}`;
  const [record, setRecord] = useState<LessonRecord>(() => {
    const saved = readRecord(storage, key);
    return { ...saved, state: lesson.restore(saved.state) };
  });
  const question = lesson.question(record.state);
  const index = course.lessons.indexOf(lesson);
  const next = course.lessons[index + 1];

  const update = (changes: Partial<LessonRecord>) => {
    const nextRecord = { ...record, ...changes };
    setRecord(nextRecord);
    onSaved(writeRecord(storage, key, nextRecord));
  };

  const changeState = (state: unknown) => {
    const reset = answerResetNeeded(question, lesson.question(state));
    update(reset ? { state, option: null, checked: false } : { state });
  };

  const practice = usePractice(lesson.practice ?? [], storage, `${key}/practice`);
  const tail = useMemo(() => lessonTail(lesson), [lesson]);

  // Плеер урока занимает окно под верхней полосой сайта; страница при этом не прокручивается.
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

  const Staged = lesson.stage ?? GenericLectureStage;
  const nextHref = next ? lessonHash(course, next) : summaryHash(course);
  const nextLabel = next ? `Урок ${next.number}: ${next.title}` : 'Итог курса';
  const stageValue: LessonStageValue = {
    course,
    lesson,
    record,
    question,
    changeState,
    answerMain: (option) => update({ option, checked: true, done: record.done || option === question?.correct }),
    practice: lesson.practice ? practice : null,
    nextHref,
    nextLabel,
  };
  const panels = [
    {
      id: 'course',
      label: `Курс ${course.number} · урок ${lesson.number}`,
      content: (
        <div className="c-panel-course">
          <a className="c-panel-back" href="#study">
            ← Все курсы
          </a>
          <Syllabus course={course} current={lesson.id} storage={storage} />
        </div>
      ),
    },
    {
      id: 'text',
      label: 'Конспект',
      content: (
        <div className="c-panel-text">
          {lesson.lecture ? <Lecture sections={lesson.lecture} /> : <div className="c-prose">{lesson.idea}</div>}
          <FormulaBox lesson={lesson} />
          <ReadingList lesson={lesson} />
        </div>
      ),
    },
  ];
  return (
    <section className="c-player" style={{ top }} aria-label={`Урок ${lesson.number} «${lesson.title}»`}>
      <LessonStageContext.Provider value={stageValue}>
        <Staged tail={tail} panels={panels} finish={{ label: `${nextLabel} →`, onClick: () => (window.location.hash = nextHref) }} />
      </LessonStageContext.Provider>
    </section>
  );
}
