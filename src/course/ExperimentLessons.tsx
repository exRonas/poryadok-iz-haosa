/** Связь «эксперимент → уроки»: на странице эксперимента — уроки-презентации, где тот же закон разобран по шагам. */
import { COURSES } from './courses';
import { lessonHash } from './routing';
import { EXPERIMENTS } from '../experimentsList';

export function ExperimentLessons({ id }: { id: string }) {
  const lessons = COURSES.flatMap((course) => course.lessons.filter((lesson) => lesson.experiment.hash === `#${id}`).map((lesson) => ({ course, lesson })));
  const exp = EXPERIMENTS.find((e) => e.id === id);
  return (
    <nav className="x-lessons" aria-label="Уроки по теме">
      {exp ? (
        <span className="x-badge" aria-label={`Формула эксперимента: ${exp.formula}`}>
          <svg viewBox="-24 -24 48 48" width="40" height="40" aria-hidden="true">
            <polygon points="20.8,12 0,24 -20.8,12 -20.8,-12 0,-24 20.8,-12" />
          </svg>
          {exp.formula}
        </span>
      ) : null}
      {lessons.length ? <span>Разобрано в уроках:</span> : null}
      <span>Разобрано в уроках:</span>
      {lessons.map(({ course, lesson }) => (
        <a key={`${course.id}/${lesson.id}`} className="x-lesson" href={lessonHash(course, lesson)}>
          <b>{lesson.number}</b> {lesson.title}
        </a>
      ))}
    </nav>
  );
}
