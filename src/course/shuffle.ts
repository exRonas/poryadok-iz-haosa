import type { QuizQuestion } from './math';

/** Перестановка вариантов ответа, одна и та же для одного seed: правильный ответ переезжает вместе с вариантами. */
export function shuffleQuestion(question: QuizQuestion, seed: number): QuizQuestion {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const order = question.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...question, options: order.map((i) => question.options[i]), correct: order.indexOf(question.correct) };
}
