# Plotline

[Open the browser demo](https://vinhbin.github.io/plotline/)

A lecture says “look at this dip.” A student listening without the slide still needs to know **how far the line falls, and when**.

Plotline turns the graph's numbers into a pitch trace and a reviewed spoken description. It places both in the recording, reusing digital silence first. A student can listen to the result on a regular audio player or open a self-contained study sheet to jump between graphs and read the exact values.

## Hosted browser demo

Press **Play lecture** or choose **Hear graph**. The three sample descriptions and the optional NASA Kepler preset include prerecorded synthetic narration. Custom text switches to **Pitch only** and appears in the exported HTML. The static editor has no speech server and sends no recording, text or graph data over the network. Download your export before leaving.

For GitHub Pages or another static host, run `npm ci` and `npm run build` and serve the contents of `dist/` under any directory prefix. The build uses `vite build --base=./`. With Python Playwright and Chromium installed, `python qa-static.py` checks the actual bundle below `/plotline/` on loopback. It tests narration, a custom pitch-only cue, exported timings and the absence of external calls or network writes.

## Run locally

Use Node.js 24 and npm. The complete authoring workflow uses Windows with Windows PowerShell 5.1, System.Speech and an installed English voice. The bundled lesson, pitch-only editing and offline study sheets need no speech service. Tested with Node 24 and Chromium on Windows.

```powershell
npm ci
npm start
```

Open [http://127.0.0.1:4312](http://127.0.0.1:4312). The server binds to loopback. No account, token or cloud service is needed. Once dependencies are installed, ordinary use works offline.

### A one-minute tour

1. Press **Play lecture**. After the instructor's first sentence, listen for the spoken minimum, then a falling and rising tone. Select **Original** to compare without cues. Changing tracks pauses playback.
2. Select **The transit dip** and **Hear graph**. Tab to the graph slider and use the arrow keys to hear individual points. The data-table button gives a second route to exact values.
3. Edit **A repeating signal** with its pencil. Choose **Load Kepler · TrES-2**, review the replacement description and **Save cue**. The hosted build includes this narration. The local authoring server uses a Windows voice, so select **Pitch only** on other operating systems. The real series has 433 points. Its minimum is 98.5923 percent of median brightness at hour 112.7971. Use **Hear graph** to listen for the four dips.
4. Open **View timing**. It compares the current track with a full pause at every cue. The optional Kepler series is longer than the starter graph. Check timing before and after changing it.
5. Export **Described audio** for the WAV, **Interactive study sheet** for a portable HTML player and tables, or **Timing report** for JSON. Open the HTML in a browser without running Plotline. The sheet embeds the recording and all graph values.

### Add a recording

Use **New lecture** and choose audio supported by your browser. Start with a short WAV or MP3, 1 second to 10 minutes and up to 60 MB. Seek to the first reference to a graph. Choose **Add cue**, enter a title, then paste or load a CSV. Use an original source timestamp in tenths of a second. Up to 20 distinct cues are supported.

```csv
Hours,Brightness (%)
0,100
1,98
2,100
```

Use two unquoted column names, each up to 36 characters, and 2–2,000 numeric pairs. Give x in strictly increasing order. Use decimals without thousands separators, missing fields or scientific notation. File uploads are limited to 80 KB. Each graph has its own pitch range. Choose **Describe min and max from data** or write a short description that states the units, shape and context. Check pronunciation before distributing the recording. Recheck the wording whenever you change data.

**Work is held in memory.** Reloading or replacing a lecture clears edits. Export before leaving. Exports are listening and review artifacts, not editable session backups. The recording is decoded in the browser. Only text for newly synthesized descriptions goes to the local Windows process. Use material you have permission to adapt. Treat exported recordings and tables as carefully as the originals.

## How it works

- [core.js](core.js) validates numeric series and linearly interpolates the graph at time positions proportional to x. It maps normalized y logarithmically from 220 to 660 Hz. A continuous phase oscillator, quiet second harmonic and amplitude ramps render a mono pitch trace. A flat series uses the midpoint. Duration varies between 3.4 and 18 seconds with point count.
- [media.js](media.js) decodes and downmixes source recordings to 22,050 Hz mono, prepares cue audio and writes the study sheet. [voice.js](voice.js) sends plain text to System.Speech via a fixed PowerShell command. [vite.config.js](vite.config.js) exposes a loopback endpoint for the local app with origin and size checks. A static build has no speech process.
- The scheduler considers each interval from the requested source time to the next cue. It looks for a run of digital zeros beginning within six seconds, reserves 140 ms at each end and chooses the first complete fit or longest partial fit. It inserts only the remainder. If no digital pause exists, it seeks a quiet 280 ms window and inserts the full cue without replacing that audio. If neither is found, it pauses exactly where requested and flags the risk of splitting a word.
- [main.jsx](main.jsx) renders the A/B control, waveform, timings and accessible dialogs. [Plot.jsx](Plot.jsx) draws the same samples used for audio. The WAV encoder writes 16-bit PCM. The scheduler preserves all nonzero **decoded mono samples** ahead of final quantization. Downmixing, resampling and quantization can change the original source sound.
- [lesson.js](lesson.js) contains the original illustrative lecture script and three synthetic graphs. The distributed WAVs use [Piper en_US-ljspeech-medium](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ljspeech/medium/MODEL_CARD), trained on the [public-domain LJ Speech dataset](https://keithito.com/LJ-Speech-Dataset/). See [credits and licenses](public/NOTICE.txt). [Measured Kepler data and reproduction steps](research/README.md) are separate.

### Optional voice asset rebuild

The checked-in audio is ready to play. To regenerate it, install Python 3.12, `piper-tts==1.9.2`, NumPy, ONNX Runtime and FFmpeg. Download the [ONNX model and companion JSON](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/ljspeech/medium) to `qa-output/tts/voice.onnx` and `qa-output/tts/voice.onnx.json`, then run `npm run demo`. The script adjusts tempo to fit the sample's original edit points. Voice weights and inference tools are excluded from the public build. The local authoring workflow still uses Windows voices for newly rendered descriptions.

## Verification

```powershell
npm test
npm run build
```

With the local server running, use a second terminal for the browser suite. Install the optional Python tooling if needed.

```powershell
python -m pip install playwright
python -m playwright install chromium
npm run qa
```

The full browser test uses Windows speech and saves local screenshots and downloads under ignored `qa-output/`. [Evidence and prior art](PLAN.md) records the scoped comparison and limitations. [Submission draft](SUBMISSION.md) lists eligibility checks, AI assistance and remaining work. [Demo script](DEMO.md) gives a recording plan.

## Boundaries

This is an audio authoring prototype. It needs a human to supply graph data, choose cue times and review the description. It does not transcribe arbitrary lectures, extract charts from images, synchronize new audio with video, or certify accessibility. Extending a quiet window may disrupt phrasing. Irregular observations are joined linearly, including across gaps. A fast dip can be hard to hear, and normalized pitch cannot compare magnitude across graphs. The tables remain available for precision. No student outcome or physical-device accessibility study has been conducted.
