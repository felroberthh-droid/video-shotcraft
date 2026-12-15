# Weiterarbeiten am Projekt „Your Brain Is Not Your Friend“

Diese Anleitung erklärt, wie du dieses Stickman-Projekt in einer neuen Claude-Sitzung fortsetzt.

## 1. Wichtig vorab: Das Projekt muss gesichert sein

Diese Sitzung läuft in einem Cloud-Container, der nach einiger Zeit gelöscht wird.
Der Ordner `/home/user/brain-not-your-friend` ist **kein** Git-Repository.
Solange er nicht in ein Repository gepusht wurde, ist er in einer neuen Sitzung **weg**.

So bekommt eine neue Sitzung das Projekt:
- Das Projekt wird in ein GitHub-Repo gesichert, zum Beispiel `felroberthh-droid/video-shotcraft`.
  Es landet dort im Ordner `projects/brain-not-your-friend/` auf dem Branch `claude/kind-clarke-7icp5k`.
- Die neue Sitzung startest du mit diesem Repo und Branch.

Wenn du schon fertige Dateien hast, lade sie zusätzlich selbst herunter, vor allem die MP4s aus `output/`.

## 2. Neue Sitzung starten: Text zum Reinkopieren

> Ich arbeite an meinem Stickman-Short „Your Brain Is Not Your Friend“ (9:16, 45 s, 1080×1920, Code Engine B).
> Das Projekt liegt im Repo `felroberthh-droid/video-shotcraft` auf Branch `claude/kind-clarke-7icp5k` im Ordner `projects/brain-not-your-friend/`.
> Lies zuerst `WEITERARBEITEN.md` und `PRODUCTION_SCRIPT.md`.
> Installiere den Skill https://github.com/doorlessai/stickman-video-director nach `/root/.claude/skills/directing-stickman-videos/` (inklusive `npm install`).
> Aktueller Stand: Look v4 (Bilderbuch: Bleistift + Aquarell). Die Standbilder sind freigegeben, das Video ist in v4 noch nicht gerendert.
> Zeig mir vor jedem kompletten Neu-Rendern erst Standbilder zur Freigabe.

Danach sagst du, was du willst, zum Beispiel:
- „Rendere das ganze Video in v4.“
- „Mach eine neue Folge zum Thema Prokrastination im gleichen Stil.“

## 3. Was wo liegt

| Pfad | Inhalt |
|---|---|
| `PRODUCTION_SCRIPT.md` | Szenenplan: 10 Szenen mit Zeiten, Bild, Text und Ton |
| `narration.json` | Sprechertext in Phrasen mit Pausen; Stimme `af_heart`, Tempo 0.95 |
| `sound.json` | Musik und ca. 60 Soundeffekte mit Zeitpunkten |
| `audio/voice.wav`, `audio/phrases.json` | Fertige Stimme plus exakte Phrasen-Zeiten |
| `audio/music-bed.wav` | Fertiger Musikteppich |
| `tools/art.mjs` | Zeichenbibliothek: Figuren, Gehirn, Requisiten, Hintergründe, alle Looks |
| `tools/scenes.mjs` | Die 10 Szenen und ihre Animation |
| `tools/render.mjs` | Rendert Video, Untertitel (SRT) und Standbilder |
| `tools/tts.py` | Erzeugt die Stimme offline mit Kokoro |
| `tools_v1/`, `tools_v2/`, `tools_v3/` | Sicherungen älterer Code-Stände |
| `output/` | Videos, Untertitel, Review-Bilder, `CREDITS.txt` |

## 4. Die Looks

Der Look wird über die Umgebungsvariable `LOOK` gewählt. Standard ist jetzt **v4**.

| LOOK | Stil |
|---|---|
| `v1` | Original: flach, schwarze Linien (→ `output/film.mp4`) |
| `v2` | Mit vielen Details: Schatten, Schraffur (→ `output/film_v2.mp4`) |
| `v3` | Behutsam verfeinertes Original (nur Standbilder) |
| `v4` | **Bilderbuch**: Bleistift + Aquarell, Pergament-Untertitel (nur Standbilder, `output/design-review-v4/`) |

## 5. Befehle

Alle Befehle laufen im Projektordner.

```bash
# Standbilder zum Prüfen (Sekunden kommagetrennt) -> output/stills/
LOOK=v4 node tools/render.mjs --to 45 --out output/_tmp.mp4 --stills 2.9,6.5,12.0,30.4,38.9

# 20-Sekunden-Vorschau
LOOK=v4 node tools/render.mjs --to 20.75 --out output/preview_v4.mp4

# Komplettes Video (45 s, ca. 10–20 Minuten Renderzeit)
LOOK=v4 node tools/render.mjs --to 45 --out output/film_v4.mp4
```

`render.mjs` erledigt den Rest selbst: Es brennt die Untertitel ein, schreibt eine `.srt`, mischt Musik und Soundeffekte und normalisiert die Lautstärke auf −14 LUFS.

**Stimme neu erzeugen** (nur nötig, wenn sich der Text ändert):

```bash
pip install kokoro-onnx soundfile numpy
mkdir -p ~/kokoro && cd ~/kokoro
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
cd - && python3 tools/tts.py $PWD ~/kokoro
```

Achtung: Wenn sich die Phrasen-Zeiten ändern, müssen die Szenen in `tools/scenes.mjs` und die Soundeffekte in `sound.json` angepasst werden. Sie hängen an diesen Zeiten.

## 6. Technische Hinweise

- **Skill-Pfad:** Der Code lädt Bibliotheken aus `/root/.claude/skills/directing-stickman-videos/` (Canvas, Schriften, Audio-Mixer). Ohne installierten Skill läuft nichts.
- **Stimme offline:** Der Online-Sprachdienst (edge-tts) ist im Cloud-Container gesperrt. Deshalb läuft die Stimme offline über Kokoro.
- **Lizenzen:** Die Musik und zwei Soundeffekte sind CC BY. Die Namensnennung aus `output/CREDITS.txt` muss in jede Videobeschreibung.

## 7. Neue Folge im gleichen Stil

1. Ordner kopieren, zum Beispiel `cp -r brain-not-your-friend neue-folge`, und dort `output/` und `audio/` leeren.
2. Neues Skript in `narration.json` eintragen und die Stimme erzeugen (Abschnitt 5).
3. Szenen in `tools/scenes.mjs` an die neuen Phrasen-Zeiten anpassen. `art.mjs` mit allen Figuren und dem Look bleibt gleich.
4. Soundeffekte in `sound.json` anpassen, dann Standbilder → Freigabe → Vorschau → komplettes Video.

## 8. Fertige Texte zum Video

- **Titel:** Your Brain Is Secretly Sabotaging Your Happiness 🧠
- **Hashtags (YouTube):** #shorts #psychology #mindset #comfortzone #selfimprovement
- **Kanalname-Idee:** Brain vs. Me
- **Beschreibung:** steht im Chat; die Credits stehen in `output/CREDITS.txt`.
