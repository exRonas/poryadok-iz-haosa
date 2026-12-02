import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { loadSprites } from './course/sprites';
import './styles.css';
import './atlas.css';
import './components/home.css';
import './components/graph.css';
import './school.css';
import './course/course.css';
import './course/lesson.css';
import './course/stage/stage.css';
import './course/stage/scenes.css';
import './course/stage/lesson-stage.css';
import './course/stage/player.css';
import './course/stage/generic.css';
import './course/stage/charts.css';

// Детали из Blender нужны и урокам, и экспериментам — грузим сразу (в собранном файле они встроены).
loadSprites().catch(() => undefined);

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
