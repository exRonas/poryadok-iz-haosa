/**
 * Лекция-сцены из обычной текстовой лекции (курсы 2–4): заставка с 3D-картинкой урока,
 * затем по сцене на раздел. Текст раздела, пример и частая ошибка появляются по шагам,
 * справа — мини-опыт раздела (если есть) или крупный номер раздела на фоне картинки урока.
 */
import { useContext, type ReactNode } from 'react';
import type { LectureSection, LessonDef } from '../types';
import { LessonStageContext } from './lessonScenes';
import { type LectureStageProps, type SceneDef, type SceneViewProps, Stage } from './Stage';

function BeatCard({ title, tone, children }: { title: string; tone: 'accent' | 'theory'; children: ReactNode }) {
  return (
    <div className={`c-g-card c-g-card--${tone}`}>
      <span className="c-g-card-title">{title}</span>
      <div className="c-g-card-body">{children}</div>
    </div>
  );
}

function coverView(lesson: LessonDef) {
  return function GenericCover() {
    return (
      <div className="c-s-cover">
        <div className="c-s-cover-art">
          <img src={lesson.art} alt="" className="c-g-float" />
        </div>
      </div>
    );
  };
}

function demoView(demo: ReactNode) {
  return function GenericDemo() {
    return <div className="c-g-demo">{demo}</div>;
  };
}

function ideaView(lesson: LessonDef, index: number, section: LectureSection) {
  return function GenericIdea({ step }: SceneViewProps) {
    return (
      <div className="c-g-idea">
        <img src={lesson.art} alt="" className="c-g-idea-art c-g-float" />
        <span className="c-g-idea-num">{String(index + 1).padStart(2, '0')}</span>
        <span className="c-g-idea-title">{section.title}</span>
        {step > 0 ? <span className="c-g-idea-hint">{section.pitfall && step === (section.example ? 2 : 1) ? 'Частая ошибка' : 'Пример'}</span> : null}
      </div>
    );
  };
}

function splitTitle(title: string, accent: string) {
  const at = title.indexOf(accent);
  if (at <= 0) return { main: title, accent: '' };
  return { main: title.slice(0, at).trim(), accent: title.slice(at).trim() };
}

const cache = new WeakMap<LessonDef, SceneDef[]>();

export function lectureScenes(lesson: LessonDef): SceneDef[] {
  const cached = cache.get(lesson);
  if (cached) return cached;
  const { main, accent } = splitTitle(lesson.title, lesson.accent);
  const scenes: SceneDef[] = [
    {
      id: 'cover',
      title: lesson.title,
      layout: 'cover',
      beats: [
        <>
          {/* Длинные слова («биномиальное», «предельная») в полном размере не влезают в колонку. */}
          <span className={'c-s-title' + (Math.max(...lesson.title.split(/\s+/).map((w) => w.length)) > 9 ? ' c-s-title--compact' : '')}>
            {main}
            {accent ? (
              <>
                <br />
                <em>{accent}</em>
              </>
            ) : null}
          </span>
          <span className="c-s-lead">{lesson.lead}</span>
        </>,
      ],
      notes: <p>Урок {lesson.number}. Спросите аудиторию, что они уже знают по теме, — к ответам можно вернуться в главе «Проверь себя».</p>,
      View: coverView(lesson),
    },
    ...(lesson.lecture ?? []).map(
      (section, i): SceneDef => ({
        id: `section-${i}`,
        title: section.title,
        beats: [
          <div className="c-g-body">{section.body}</div>,
          ...(section.example ? [<BeatCard title="Пример" tone="accent">{section.example}</BeatCard>] : []),
          ...(section.pitfall ? [<BeatCard title="Частая ошибка" tone="theory">{section.pitfall}</BeatCard>] : []),
        ],
        View: section.demo ? demoView(section.demo) : ideaView(lesson, i, section),
      }),
    ),
  ];
  cache.set(lesson, scenes);
  return scenes;
}

/** Лекция-сцены для урока без собственных сцен: урок берётся из контекста плеера. */
export function GenericLectureStage({ tail = [], ...rest }: LectureStageProps) {
  const lesson = useContext(LessonStageContext)!.lesson;
  return <Stage scenes={[...lectureScenes(lesson), ...tail]} label={`Урок «${lesson.title}» в сценах`} {...rest} />;
}
