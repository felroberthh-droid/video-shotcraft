# Synthesize each phrase with Kokoro (offline), trim edge silence, join with authored gaps -> voice.wav + phrases.json
import sys, json, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
proj, model = sys.argv[1], sys.argv[2]
spec = json.load(open(f'{proj}/narration.json'))
k = Kokoro(f'{model}/kokoro-v1.0.onnx', f'{model}/voices-v1.0.bin')
sr = 24000
def trim(a, thr=0.012):
    idx = np.where(np.abs(a) > thr)[0]
    if not len(idx): return a
    s = max(0, idx[0] - int(0.03*sr)); e = min(len(a), idx[-1] + int(0.06*sr))
    return a[s:e]
out = [np.zeros(int(spec['lead']*sr), dtype=np.float32)]
t = spec['lead']; rows = []
for p in spec['phrases']:
    if p['gap']: out.append(np.zeros(int(p['gap']*sr), dtype=np.float32)); t += int(p['gap']*sr)/sr
    a, r = k.create(p['text'], voice=spec['voice'], speed=spec['speed'], lang='en-us'); assert r == sr
    a = trim(a.astype(np.float32))
    rows.append({**p, 'start': round(t, 3), 'end': round(t + len(a)/sr, 3)})
    out.append(a); t += len(a)/sr
y = np.concatenate(out)
sf.write(f'{proj}/audio/voice.wav', y, sr)
json.dump({'voice': spec['voice'], 'engine': 'kokoro-onnx v1.0', 'duration': round(len(y)/sr, 3), 'phrases': rows}, open(f'{proj}/audio/phrases.json', 'w'), indent=1)
print('duration', len(y)/sr)
for r in rows: print(f"{r['start']:6.2f}-{r['end']:6.2f} {r['text']}")
