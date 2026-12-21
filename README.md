# Plotline

[Judge guide and evidence](https://vinhbin.github.io/plotline/judge.html)

[Open Plotline](https://vinhbin.github.io/plotline/) | [Try the offline NASA lesson](https://vinhbin.github.io/plotline/orbit.html)

**“See that dip?”** The instructor points to a graph. A blind student listening to the recording needs the missing numbers and the shape of the line.

Plotline lets the student hear the same recording with the graph included. An instructor can prepare a lesson from an audio file and charts, add spoken readings and a transcript, then hand the class one self-contained HTML file. Students can replay the curve, pin exact readings, calculate differences and download notes without signing in.

Use **Read a slide** for a relative estimate from a single colored line. The [offline Android companion and camera tests](capture/README.md) cover the phone workflow and its limits. Use the source data for exact measurements.

## Run the studio locally

Use Node.js 24 and npm from this folder. The development server listens on this computer only.

```powershell
npm ci
npm start
```

Open [http://127.0.0.1:4312](http://127.0.0.1:4312). The first load opens a sample astronomy class. Future visits reopen the last saved project in the same browser profile. **Library → Open fresh sample** resets the view and keeps saved work. Ordinary use needs no cloud account, API key or internet after dependency installation.

## First ten seconds

Select **Play with Plotline**. The same opening sentence the instructor says in **Lecture only** is followed by a spoken brightness reading and the falling and rising pitch of the graph. The described excerpt lasts about 9.94 seconds. Tab first for a skip link straight to the comparison. The sample uses synthetic voices and teaching curves.

### Measure an orbit with real data

1. Select **Try NASA data** to open a separate, downloadable experiment with 433 measured brightness readings for TrES-2. It leaves your studio project alone.
2. Choose **Hear graph**. Listen for repeated drops in pitch. The graph maps 231.9696 hours to 12.99 seconds.
3. At the default threshold of 99% of median brightness, choose **Next dip → Pin reading → Next dip**. The first two local lows occur at hours 52.9656 and 112.7971, a difference of **59.8315 hours**. Try another pair. A roughly 59-hour interval suggests an orbital period. A single measured interval has sampling error.
4. Change the threshold or open the exact table. Each consecutive group below the threshold contributes one lowest reading. Gaps can hide or merge events. This classroom exercise uses a known planet. The threshold alone cannot confirm a new planet. [Data source and reproduction](research/README.md).

### Read a slide

Choose **Read a slide**. Try the practice image, use the camera, or open a JPEG, PNG or WebP. The reader traces a single colored curve against a light background. Listen to the pitch and inspect a point before choosing **Use estimate**. The editor receives relative positions, a warning and a draft description. The picture stays on the device.

The reader does not read axis labels, recognize units, or recover measured data. A colored object can be mistaken for a curve. Tilted photos, legends, text crossing the line or multiple series may fail. Use a CSV for numerical work. A related Android reader lives in [android/](android/). Browser tests do not verify a phone camera or device installation.

## Prepare a class

1. **New lecture** accepts WAV or MP3 and other browser-decodable audio from one second to ten minutes, up to 60 MB. Choose up to 20 CSV or TSV graphs in presentation order. **Try sample files** runs the same pause matching step without requiring uploads.
2. **Match pauses** detects quiet regions and proposes increasing timestamps. Review the association with each topic. The system only measures sound level and duration. Estimated placements require extra care. A timing report identifies forced pauses.
3. For a single graph, seek and select **Add cue**. Paste two columns from a spreadsheet or import a file. Each graph takes 2–2,000 data rows, two unquoted headers up to 36 characters and strictly increasing x values. Use ordinary decimal notation, without separators or missing values. Each file can be up to 80 KB.
4. **Read exact coordinates + pitch trace** assembles local number clips to speak minimum and maximum Y and the first X at each extreme. The coordinate voice says X and Y. Add your own narration for units, interpretation or surprising values. Record with explicit microphone permission or upload a 1–60 second voice clip up to 10 MB. Check the clip and its written description together.
5. The Windows development server also supports reading custom English text through Windows PowerShell 5.1 and System.Speech. That option sends only the description to a loopback process. A static build uses local coordinate speech, recorded voice clips or pitch alone. The supplied Kepler preset has prerecorded narration in the static build.
6. **Assignment & transcript** lets you rename the project, set the class task and paste or import a plain-text lecture transcript. Review all material for privacy and permissions.
7. Open **Student preview** and try the activity yourself. **Download lesson** saves the same player. **Export** also offers the audio WAV, JSON timing report and editable project backup.

```csv
Hours,Brightness (%)
0,100
1,98
2,100
```

## Using the student file

Open the downloaded HTML in a full browser with JavaScript enabled. A mail or learning-platform preview may block scripts. The file embeds the audio and measurements, loads no remote assets and works offline. Native audio controls include seeking and an adjustable rate. **Play cue** includes the narration, **Hear graph** isolates the pitch trace and **Play from here** continues through the lesson.

Use the graph selector, Previous and Next, or the value slider with arrow keys. Each step sounds its pitch and exposes the exact reading to assistive software. Pin a point for signed differences, navigate minimum and maximum, compare dips, then add readings to notes. **Read aloud** appears if the browser reports a local English voice. **Download notes** before closing the tab. Nothing sends responses to an instructor automatically.

## Privacy, recovery and limits

- Recording imports and saved edits persist through IndexedDB. Wait for **Saved in this browser**. Incomplete form drafts are not saved. Anyone with access to the same browser profile and origin can read these unencrypted projects. Localhost and 127.0.0.1 are distinct origins.
- **Library** shows approximate browser storage availability, opens saved projects, creates copies and accepts editable **.plotline** backups. Deletion requires the exact project title. Backups carry the decoded audio, graph values, narration, written text and assignment. Reimporting creates a separate project. Total backup size is limited to 90 MB.
- Clearing site data, private browsing and browser eviction can remove projects. Store a protected backup before changing devices. If a quota or revision conflict prevents saving, the current version stays in memory. Download a backup before leaving. A student file also contains the embedded recording. Only share authorized material.
- Pitch is normalized separately per graph from 220 to 660 Hz. Line segments interpolate across missing observations. Brief dips can be difficult to hear. Forced insertions can interrupt words. Files decode to mono at 22,050 Hz and the WAV uses 16-bit PCM. Long lessons can require substantial memory. Student performance, screen-reader compatibility and physical devices require further evaluation.

## Verify

```powershell
npm test
npm run build
```

The build uses relative assets and works under a local directory prefix. With Python 3.12, install the optional browser test tools once. Keep the studio running for the last two commands.

```powershell
python -m pip install playwright
python -m playwright install chromium
python qa-static.py
python qa-class.py
npm run qa
python qa-listen.py
python qa-storage.py
```

The static suites serve a temporary private build on loopback. They check import, autosave, backup recovery and the actual downloaded lesson with networking disabled. The local suites include two-tab conflicts, recovery under simulated storage failure, Windows voice rendering, desktop and mobile viewport checks, accessibility audits and the keyboard path to the orbit exercise. Local screenshots and test artifacts go to ignored **qa-output/**.

## Implementation and credits

- [Audio engine](core.js), [project validation and chart placement](projects.js), [IndexedDB](library.js), [spoken numbers](coordinates.js) and [student player](student.html). [Evidence and design decisions](PLAN.md) covers the tests and alternatives.
- [Piper en_US-ljspeech-medium](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ljspeech/medium/MODEL_CARD) and the [public-domain LJ Speech dataset](https://keithito.com/LJ-Speech-Dataset/) underpin the bundled speech. [Notices](public/NOTICE.txt) lists component credits. For optional regeneration, install Python 3.12, piper-tts 1.9.2, NumPy, ONNX Runtime and FFmpeg. Place the model and companion configuration in qa-output/tts/voice.onnx and qa-output/tts/voice.onnx.json. Run `npm run demo` and `python make-words.py`. The model and tools are excluded from distribution.
- [Submission draft and AI disclosure](SUBMISSION.md) and [recording plan](DEMO.md). No entry has been submitted.
