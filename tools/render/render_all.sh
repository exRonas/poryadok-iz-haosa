#!/usr/bin/env bash
# Перерисовать все 3D-картинки учебного режима. Запуск из корня проекта: bash tools/render/render_all.sh
# Нужны Blender 5.3 (путь — в BLENDER) и Python с Pillow.
set -euo pipefail
BLENDER="${BLENDER:-/c/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W 2>/dev/null || pwd)"
WORK="$ROOT/.superpowers/render"
ART="$ROOT/src/course/art"
mkdir -p "$WORK/frames" "$WORK/frames960" "$ART"

render() { "$BLENDER" -b --factory-startup -P "$ROOT/tools/render/assets.py" -- "$@" 2>&1 | grep -E "WROTE|FRAME|MISSING|Traceback" || true; }

for asset in hero course-descriptive course-distributions course-limits course-montecarlo lesson-sample lesson-center lesson-spread lesson-outliers lesson-bernoulli lesson-moments lesson-walk lesson-normal lesson-lln lesson-noise lesson-clt lesson-chaos lesson-share lesson-area lesson-precision lesson-indicator; do
  render --asset "$asset" --out "$WORK/$asset.png" --samples 256
done
python "$ROOT/tools/render/to_webp.py" "$WORK/hero.png" "$ART/hero.webp" --width 1200 --no-trim
for asset in course-descriptive course-distributions course-limits course-montecarlo; do
  python "$ROOT/tools/render/to_webp.py" "$WORK/$asset.png" "$ART/$asset.webp" --width 900
done
for asset in lesson-sample lesson-center lesson-spread lesson-outliers lesson-bernoulli lesson-moments lesson-walk lesson-normal lesson-lln lesson-noise lesson-clt lesson-chaos lesson-share lesson-area lesson-precision lesson-indicator; do
  python "$ROOT/tools/render/to_webp.py" "$WORK/$asset.png" "$ART/$asset.webp" --width 1100
done

# Анимация шапки: 144 кадра (6 с при 24 к/с), бесшовный цикл; около 15 минут на RTX 5060 Ti.
render --asset hero --frames 144 --frame-dir "$WORK/frames" --samples 96 --res 1200x900
python "$ROOT/tools/render/to_webp.py" --frames "$WORK/frames" "$WORK/frames960" --width 960
"$BLENDER" -b --factory-startup -P "$ROOT/tools/render/encode.py" -- "$WORK/frames960" "$ART/hero.webm" 24 1800 2>&1 | grep -E "ENCODED|Traceback" || true

# Лекции-сцены курса 1: заставки (кадр без обрезки — совпадает с видео) и итоговые картинки.
for asset in lecture-chaos lecture-balance lecture-spread lecture-outlier; do
  render --asset "$asset" --out "$WORK/$asset.png" --samples 256
  python "$ROOT/tools/render/to_webp.py" "$WORK/$asset.png" "$ART/$asset.webp" --width 960 --no-trim
done
for asset in lecture-order lecture-balance-end lecture-spread-end lecture-outlier-end; do
  render --asset "$asset" --out "$WORK/$asset.png" --samples 256
  python "$ROOT/tools/render/to_webp.py" "$WORK/$asset.png" "$ART/$asset.webp" --width 1100
done
# Анимации заставок: «хаос» 6 с (144 кадра), остальные 5 с (120 кадров).
rm -rf "$WORK/chaos" "$WORK/chaos800"
render --asset lecture-chaos --frames 144 --frame-dir "$WORK/chaos" --samples 48 --res 1000x750
python "$ROOT/tools/render/to_webp.py" --frames "$WORK/chaos" "$WORK/chaos800" --width 800
"$BLENDER" -b --factory-startup -P "$ROOT/tools/render/encode.py" -- "$WORK/chaos800" "$ART/lecture-chaos.webm" 24 1000 2>&1 | grep -E "ENCODED|Traceback" || true
for asset in lecture-balance lecture-spread lecture-outlier; do
  rm -rf "$WORK/$asset-f" "$WORK/$asset-s"
  render --asset "$asset" --frames 120 --frame-dir "$WORK/$asset-f" --samples 48 --res 1000x750
  python "$ROOT/tools/render/to_webp.py" --frames "$WORK/$asset-f" "$WORK/$asset-s" --width 720
  "$BLENDER" -b --factory-startup -P "$ROOT/tools/render/encode.py" -- "$WORK/$asset-s" "$ART/$asset.webm" 24 700 2>&1 | grep -E "ENCODED|Traceback" || true
done

du -ch "$ART"/* | tail -1

# Заставки лекций курсов 2–4 (tools/render/covers.py): 72 кадра, 3 с, 720 × 540.
for c in 21 22 23 24 31 32 33 34 41 42 43 44; do
  rm -rf "$WORK/cover-$c" "$WORK/cover-$c-s"
  render --asset cover-$c --frames 72 --frame-dir "$WORK/cover-$c" --samples 12 --res 720x540
  python "$ROOT/tools/render/to_webp.py" "$WORK/cover-$c/f0000.png" "$ART/cover-$c.webp" --width 960 --no-trim
  python "$ROOT/tools/render/to_webp.py" --frames "$WORK/cover-$c" "$WORK/cover-$c-s" --width 720
  "$BLENDER" -b --factory-startup -P "$ROOT/tools/render/encode.py" -- "$WORK/cover-$c-s" "$ART/cover-$c.webm" 24 600 2>&1 | grep -E "ENCODED|Traceback" || true
done
