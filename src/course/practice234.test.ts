import { describe, expect, it } from 'vitest';
import { choose } from './lectures/lectureMath';
import * as P from './practice234';
import { shuffleQuestion } from './shuffle';

const banks = Object.entries(P).filter(([name]) => name.startsWith('PRACTICE_'));

describe('тренировка курсов 2–4', () => {
  it('12 уроков по 8 вопросов', () => {
    expect(banks).toHaveLength(12);
  });
  for (const [name, bank] of banks) {
    it(`${name}: 3–4 разных варианта, правильный первый, есть разбор`, () => {
      expect(bank).toHaveLength(8);
      for (const q of bank) {
        expect(q.correct).toBe(0);
        expect(q.options.length).toBeGreaterThanOrEqual(3);
        expect(q.options.length).toBeLessThanOrEqual(4);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.explanation.length).toBeGreaterThan(20);
        const s = shuffleQuestion(q, 7);
        expect(s.options[s.correct]).toBe(q.options[0]);
      }
    });
  }
});

describe('числа в ответах курсов 2–4', () => {
  const near = (a: number, b: number, eps = 0.005) => expect(Math.abs(a - b)).toBeLessThan(eps);
  it('2.1: сочетания и биномиальные вероятности', () => {
    expect(choose(4, 2)).toBe(6);
    expect(2 ** 5).toBe(32);
    near(choose(3, 1) / 8, 3 / 8);
    near(0.8 ** 10, 0.107);
  });
  it('2.2–2.4: E, D, блуждание, нормальное', () => {
    expect(20 * 0.25).toBe(5);
    near(20 * 0.25 * 0.75, 3.75);
    expect(100 * (2 * 0.6 - 1)).toBeCloseTo(20);
    expect((2 + 8) / 2).toBe(5);
    expect(Math.sqrt(100 * 0.5 * 0.5)).toBe(5);
    expect((185 - 170) / 10).toBe(1.5);
    near(10 * 0.05 * 0.95, 0.475);
  });
  it('3.x: σ частоты, Чебышёв, шум, кубики', () => {
    near(Math.sqrt(0.25 / 100), 0.05);
    near(0.25 / (100 * 0.01), 0.25);
    expect(20 / Math.sqrt(4)).toBe(10);
    expect((8 / 2) ** 2).toBe(16);
    expect(10 * 3.5).toBe(35);
  });
  it('4.x: доля, интервал, площадь, ошибка, индикаторы', () => {
    expect(50 / 200).toBe(0.25);
    near((4 * 785) / 1000, 3.14);
    near(6 * 0.4, 2.4);
    near(Math.sqrt(0.25 / 10000), 0.005, 1e-9);
    near(0.2 * 0.8, 0.16, 1e-9);
    near(10 / 6, 1.67, 0.01);
  });
});
