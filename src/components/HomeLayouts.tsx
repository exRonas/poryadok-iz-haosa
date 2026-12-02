/**
 * Два альтернативных вида главной: «Бенто» — сетка плиток разного размера (заставка, курсы, эксперименты)
 * и «Путь» — четыре курса как станции маршрута, от каждой — ответвления к экспериментам.
 * Вид «Атлас» — прежняя главная (Gallery).
 */
import type { CSSProperties, ReactNode } from 'react';
import heroPoster from '../course/art/hero.webp';
import heroVideo from '../course/art/hero.webm';
import { Art } from '../course/Art';
import { doneLessons } from '../course/Catalog';
import { COURSES } from '../course/courses';
import { browserStorage, readRecord } from '../course/progress';
import { lessonHash, summaryHash } from '../course/routing';
import type { CourseDef } from '../course/types';

export type HomeLayout = 'atlas' | 'bento' | 'path';
export const LAYOUTS: { id: HomeLayout; label: string }[] = [
  { id: 'atlas', label: 'Атлас' },
  { id: 'bento', label: 'Бенто' },
  { id: 'path', label: 'Путь' },
];

export interface HomeItem {
  id: string;
  title: string;
  hint: string;
}

/** Куда вести по курсу: первый непройденный урок или итог. */
function courseHref(course: CourseDef) {
  const storage = browserStorage();
  const next = course.lessons.find((lesson) => !readRecord(storage, `${course.id}/${lesson.id}`).done);
  return next ? lessonHash(course, next) : summaryHash(course);
}

function Progress({ course }: { course: CourseDef }) {
  const storage = browserStorage();
  const done = doneLessons(course, storage);
  return (
    <span className="h-progress" aria-label={`Пройдено ${done} из ${course.lessons.length}`}>
      {course.lessons.map((lesson) => (
        <i key={lesson.id} className={readRecord(storage, `${course.id}/${lesson.id}`).done ? 'is-done' : undefined} />
      ))}
      <b>
        {done}/{course.lessons.length}
      </b>
    </span>
  );
}

export function Bento({ items, preview, onOpen }: { items: readonly HomeItem[]; preview: (id: string) => ReactNode; onOpen: (id: string) => void }) {
  return (
    <section className="h-bento" aria-label="Главная: плитки">
      <div className="h-tile h-tile--hero">
        <div className="h-hero-copy">
          <p className="h-kicker">Лаборатория визуальной математики</p>
          <h1 className="h-title">
            Порядок
            <br />
            <em>из хаоса</em>
          </h1>
          <p className="h-lead">4 курса по матстату в формате презентаций и 7 больших экспериментов.</p>
          <a className="c-btn" href={courseHref(COURSES[0])}>
            Начать с курса 1 →
          </a>
        </div>
        <Art size="hero" src={heroPoster} video={heroVideo} alt="" />
      </div>
      {COURSES.map((course, i) => (
        <a key={course.id} className={`h-tile h-tile--course h-tile--c${i + 1}`} href={courseHref(course)} style={{ '--i': i } as CSSProperties}>
          <span className="h-kicker">Курс {course.number}</span>
          <span className="h-tile-title">{course.title}</span>
          <span className="h-tile-text">{course.summary}</span>
          <Progress course={course} />
          <img src={course.art} alt="" className="h-tile-art" />
        </a>
      ))}
      {items.map((item, i) => (
        <button key={item.id} type="button" className={`h-tile h-tile--exp h-tile--e${i + 1}`} onClick={() => onOpen(item.id)} style={{ '--i': i + 4 } as CSSProperties}>
          <span className="h-tile-plate">{preview(item.id)}</span>
          <span className="h-kicker">Эксперимент</span>
          <span className="h-tile-title h-tile-title--sm">{item.title}</span>
        </button>
      ))}
    </section>
  );
}

export function Path({ items, onOpen }: { items: readonly HomeItem[]; onOpen: (id: string) => void }) {
  const byId = new Map(items.map((item) => [item.id, item]));
  return (
    <section className="h-path" aria-label="Главная: маршрут по курсам">
      <header className="h-path-head">
        <p className="h-kicker">Маршрут</p>
        <h1 className="h-title">
          От выборки
          <br />
          <em>до Монте-Карло</em>
        </h1>
        <p className="h-lead">Четыре станции. На каждой — уроки-презентации и большие эксперименты, где тот же закон виден целиком.</p>
      </header>
      <ol className="h-stations">
        {COURSES.map((course, i) => (
          <li key={course.id} className="h-station" style={{ '--i': i } as CSSProperties}>
            <span className="h-station-dot" aria-hidden="true">
              {course.number}
            </span>
            <a className="h-station-card" href={courseHref(course)}>
              <img src={course.art} alt="" className="h-station-art" />
              <span className="h-kicker">Курс {course.number}</span>
              <span className="h-tile-title">{course.title}</span>
              <span className="h-tile-text">{course.topics}</span>
              <Progress course={course} />
            </a>
            <div className="h-branches">
              {course.experiments.map((exp) => {
                const id = exp.hash.slice(1);
                const item = byId.get(id);
                return (
                  <button key={id} type="button" className="h-branch" onClick={() => onOpen(id)}>
                    <span className="h-kicker">Эксперимент</span>
                    {item?.title ?? exp.label}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function LayoutSwitch({ value, onChange }: { value: HomeLayout; onChange: (layout: HomeLayout) => void }) {
  return (
    <div className="h-switch" role="group" aria-label="Вид главной">
      <span>Вид</span>
      {LAYOUTS.map((layout) => (
        <button key={layout.id} type="button" aria-pressed={value === layout.id} onClick={() => onChange(layout.id)}>
          {layout.label}
        </button>
      ))}
    </div>
  );
}
