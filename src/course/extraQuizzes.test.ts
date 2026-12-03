import { describe, expect, it } from 'vitest';
import { COURSES } from './courses';
import { EXTRA_QUIZZES, lessonPractice } from './extraQuizzes';
import { readPractice } from './Practice';
import { PREFIX } from './progress';

const lessons = COURSES.flatMap((course) => course.lessons);

describe('дополнительные вопросы тренировки', () => {
  it('ключи совпадают с уроками', () => {
    expect(Object.keys(EXTRA_QUIZZES).sort()).toEqual(lessons.map((lesson) => lesson.id).sort());
  });

  it('идут после основных, без повторов по тексту, массив стабилен', () => {
    for (const lesson of lessons) {
      const all = lessonPractice(lesson);
      expect(all.slice(0, lesson.practice?.length ?? 0)).toEqual(lesson.practice ?? []);
      expect(new Set(all.map((q) => q.text.toLowerCase())).size).toBe(all.length);
      expect(all.length).toBeGreaterThan(lesson.practice?.length ?? 0);
      expect(lessonPractice(lesson)).toBe(all);
    }
  });
});

describe('readPractice', () => {
  const store = (value: unknown) => {
    const data: Record<string, string> = { [PREFIX + 'k']: JSON.stringify(value) };
    return { getItem: (key: string) => data[key] ?? null, setItem: () => {}, removeItem: () => {} };
  };

  it('сохраняет старые ответы, когда в конец добавились вопросы', () => {
    const saved = { round: 0, index: 7, answers: [1, 0], checked: [true, true], first: [true, false], finished: true };
    const record = readPractice(store(saved), 'k', 4);
    expect(record.answers).toEqual([1, 0, null, null]);
    expect(record.first).toEqual([true, false, null, null]);
    expect(record.checked).toEqual([true, true, false, false]);
    expect(record.finished).toBe(false);
  });

  it('начинает заново, если вопросов стало меньше', () => {
    const saved = { answers: [1, 0, 2], first: [true, true, true] };
    expect(readPractice(store(saved), 'k', 2).first).toEqual([null, null]);
  });
});
