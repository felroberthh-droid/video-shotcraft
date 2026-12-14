# Two Germanys — FX pass

Remotion project that re-composites the finished film (`public/src.mp4`) and adds five video-shotcraft shot cards,
re-skinned to the film's paper / ink / map look. Effect timings live at the top of `src/Main.tsx`.

| Time | Card | What happens |
|---|---|---|
| 25.7–28.2 s | print-texture-transitions · ink-bleed-reveal | Ink drop lands on Berlin, bleeds the 1949 map into the dark 1961 chapter (replaces the desk pull-back there) |
| 28.5–32.4 s | chart-live-moves · unit-dot-swarm-regroup | 135 paper dots (1 dot ≈ 20,000 people) flee East Berlin and pack into West Berlin |
| 42.4–44.3 s | timeline-travel | Paper tape ruler races 1961 → 1989, hard brake on 1989 exactly when the year tag flips |
| 45.4–47.8 s | sakuga-timing-shift | Push toward the wall on 3s with paper boil, 2 impact frames, smooth on-1s release at the tear |
| 53.5–57.6 s | tension-camera-moves · pull-back-isolation | Close-up on Greta pulls back to the whole country, edges sink into shadow, hands off to the film's own outro |

Captions are pinned 1:1 whenever the camera moves (clean plate = source frame 0 for the map scene).

```bash
npm i
# put the original film at public/src.mp4, then:
ffmpeg -i public/src.mp4 -frames:v 1 public/plate0.png
npx remotion render src/index.ts TwoGermanysFX out/two-germanys-fx.mp4 --crf=16
```
