/** Финальный тест: итоговые вопросы всех четырёх курсов и общая шпаргалка — в том же плеере, что итог курса. */
import { COURSES } from './courses';
import type { CourseDef } from './types';

export const FINAL: CourseDef = {
  id: 'final',
  number: 5,
  title: 'Финальный тест',
  summary: 'Итоговые вопросы всех четырёх курсов.',
  topics: COURSES.map((course) => course.title).join(' · '),
  art: COURSES[0].art,
  lessons: [],
  ready: true,
  cheatsheet: COURSES.flatMap((course) => course.cheatsheet ?? []),
  summaryQuestions: COURSES.flatMap((course) => course.summaryQuestions),
  experiments: [],
};
