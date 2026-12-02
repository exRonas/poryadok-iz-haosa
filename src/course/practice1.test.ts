import { describe, expect, it } from 'vitest';
import { iqrFences, mean, median, quartiles, variance } from './lectures/lectureMath';
import { PRACTICE_11, PRACTICE_12, PRACTICE_13, PRACTICE_14 } from './practice1';
import { shuffleQuestion } from './shuffle';

const ALL = { '1.1': PRACTICE_11, '1.2': PRACTICE_12, '1.3': PRACTICE_13, '1.4': PRACTICE_14 };

describe('тренировка курса 1', () => {
  for (const [lesson, bank] of Object.entries(ALL)) {
    it(`урок ${lesson}: 8 вопросов, 3–4 разных варианта, правильный — первый в исходнике`, () => {
      expect(bank).toHaveLength(8);
      for (const q of bank) {
        expect(q.correct).toBe(0);
        expect(q.options.length).toBeGreaterThanOrEqual(3);
        expect(q.options.length).toBeLessThanOrEqual(4);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.explanation.length).toBeGreaterThan(20);
      }
    });
  }

  it('перемешивание сохраняет правильный ответ и одинаково для одного seed', () => {
    for (const bank of Object.values(ALL)) {
      bank.forEach((q, i) => {
        const a = shuffleQuestion(q, 100 + i);
        const b = shuffleQuestion(q, 100 + i);
        expect(a.options).toEqual(b.options);
        expect(a.options[a.correct]).toBe(q.options[q.correct]);
        expect([...a.options].sort()).toEqual([...q.options].sort());
      });
    }
  });

  it('правильный ответ после перемешивания стоит в разных позициях', () => {
    const positions = new Set(Object.values(ALL).flatMap((bank) => bank.map((q, i) => shuffleQuestion(q, 7919 + i * 104729).correct)));
    expect(positions.size).toBeGreaterThanOrEqual(3);
  });
});

describe('числа в ответах совпадают с расчётом', () => {
  it('1.2: среднее, медианы, пятое отклонение, новое среднее', () => {
    expect(mean([3, 5, 6, 10])).toBe(6);
    expect(median([9, 2, 12, 4, 7])).toBe(7);
    expect(median([1, 3, 4, 8, 10, 20])).toBe(6);
    expect(-3 - 1 + 0 + 2 + 2).toBe(0);
    expect((5 * 4 + 7) / 6).toBe(4.5);
  });

  it('1.3: дисперсия, IQR для чётного N', () => {
    expect(variance([-2, -1, 0, 1, 2])).toBe(2);
    const { q1, q3 } = quartiles([1, 3, 4, 6, 8, 9, 11, 14]);
    expect(q1).toBe(3.5);
    expect(q3).toBe(10);
  });

  it('1.4: зарплаты отдела — среднее, медиана, границы 1,5·IQR', () => {
    const staff = [44, 46, 48, 50, 50, 52, 54, 55, 56, 2000];
    expect(mean(staff)).toBe(245.5);
    expect(median(staff)).toBe(51);
    expect(quartiles(staff)).toEqual({ q1: 48, q3: 55 });
    expect(iqrFences(staff)).toEqual({ low: 37.5, high: 65.5, iqr: 7 });
  });

  it('1.4: при N = 10 z-оценка не превышает √(N − 1) = 3', () => {
    const xs = [158, 162, 165, 168, 170, 171, 173, 176, 180, 1700];
    const m = mean(xs);
    const z = (1700 - m) / Math.sqrt(variance(xs));
    expect(z).toBeLessThan(3);
    expect(z).toBeGreaterThan(2.9);
  });
});
