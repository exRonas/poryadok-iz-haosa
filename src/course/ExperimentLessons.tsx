/** Связь «эксперимент → уроки»: на странице эксперимента — уроки-презентации, где тот же закон разобран по шагам. */
import { COURSES } from './courses';
import { lessonHash } from './routing';

export function ExperimentLessons({ id }: { id: string }) {
  const lessons = COURSES.flatMap((course) => course.lessons.filter((lesson) => lesson.experiment.hash === `#${id}`).map((lesson) => ({ course, lesson })));
  if (!lessons.length) return null;
  return (
    <nav className="x-lessons" aria-label="Уроки по теме">
      <span>Разобрано в уроках:</span>
      {lessons.map(({ course, lesson }) => (
        <a key={`${course.id}/${lesson.id}`} className="x-lesson" href={lessonHash(course, lesson)}>
          <b>{lesson.number}</b> {lesson.title}
        </a>
      ))}
    </nav>
  );
}
