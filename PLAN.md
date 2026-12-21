# Plotline · 21 December 2026

A blind student replays “look at this dip” in an astronomy lecture. How deep, and when? A teaching assistant who has the graph's two-column CSV can put a spoken coordinate and an audible trace directly into the recording. Students can inspect each exact point with the keyboard.

## First proof before UI

The simplest strong correctness baseline is an extended description at every cue, adding the full duration. On three controlled 10-second sources (long pause, short pause and uninterrupted signal) place identical 3-second cues at 2 seconds. Require at least 25% less added time across the set with zero overwritten nonzero samples, exact cue samples, preserved order and explicit fallback for uninterrupted sound. Abandon automatic placement if either safety or time check fails. Synthetic data tests the editing mechanism only. Recheck on the generated lecture and a browser upload.

## Build order

1. Prove quiet interval selection and rendering at sample resolution. Parse strict paired values. Map elapsed x onto playback time and normalized y onto pitch.
2. Render a synthetic astronomy lecture locally, then reuse the same engine for recordings and edited tables. Export WAV and an accessible, stand-alone HTML study sheet.
3. Ship a trace player, point inspector, description editor, real waveform and source comparison. Exercise keyboard, narrow screens, failure, source replacement and exported files. Verify before drafting claims.

## Design

A light instrument desk. Ink #142338, ocean #1455bc, frost #eff4fa, white #ffffff, night #081936, apricot #ffbb76. DM Sans for voice and IBM Plex Mono for readings. A large observatory diagram carries both the transit shape and its audible playhead. A static poster would hide the correspondence. Keep the illustration inside the sample, with neutral graph space for custom data.

```
brand                       import   export
lesson                       original / described
interactive plot             cue index and editor
scrub through actual samples • player
```

On mobile, controls follow the chart and precede the cue list. No login, special hardware, third-party API, student account or external upload required.

## Why this scope

A [recorded-presentation study](https://arxiv.org/abs/2612.23879) reports difficulty accessing visual information, with improvements after adding spoken descriptions and timing concerns among 12 blind and low-vision participants. The paper's algorithm edits filler speech. Plotline's conservative rule retains the speaker's decoded audio and requires an author to provide chart values. Its target is a course assistant preparing a short recorded explanation for a student who needs both trend and exact coordinates.

Three mechanisms were considered. A general slide describer needs reliable image interpretation and review of lecture-specific notation. A stand-alone chart sonifier still requires switching between tools while listening. Pairing the author’s source data with the lecture allows exact point checks and a timing audit in one workflow. It costs the author time to supply that data, and many recordings lack it. The pilot excludes arbitrary slide extraction, automatically inferred narration, live streaming and video alignment.

| Question | Internal planning assessment | What would change it |
|---|---|---|
| Consequence | 4/5. Missing coordinates can undermine an exercise | Verify the exercise actually depends on those coordinates |
| Evidence | 3/5. Relevant study of presentations, limited direct evidence for graph tasks | Test a graph-specific exercise with intended students |
| Differentiation | 3/5. Inline and extended description tools already exist | Measure author effort against an experienced editor |
| Feasibility | 4/5. Measured local audio path and reusable fixtures | Test other operating systems and classroom audio |
| Demonstration | 5/5. Same source, audible switch, independent exported file | Verify playback on judges' hardware |
| Engineering | 4/5. Sample-aware insertion, oscillator and time mapping | Test very dense peaks and many overlapping timing requests |

These are planning judgments, not event scores. The audio mechanism passed the threshold below. Student value is still a hypothesis.

## Existing workflows and inspirations

Reviewed December 21, 2026. The comparisons below are based on published descriptions, without hands-on benchmarking of those products.

| Existing option | What it provides | Question for a matched trial |
|---|---|---|
| [YouTube Studio](https://support.google.com/youtube/answer/16166822?hl=en-134) | A way to add a descriptive audio track | Who authors the accessible graph audio in the first place? |
| [YouDescribe](https://youdescribe.org/support/tutorial) and [Able Player](https://www.w3.org/WAI/media/av/player/) | Inline or extended description workflows | With identical charts, how many manual steps produce both a recording and exact-value tables? |
| [Wistia and 3Play](https://support.wistia.com/en/articles/8284318-audio-descriptions) | Professional audio descriptions with extended playback | Can a TA with chart CSV files do this locally under a course deadline? |
| [Gemini video analysis](https://firebase.google.com/docs/ai-logic/analyze-video) | Timestamped analysis of a video and its audio | How closely does graph extraction match the instructor's raw coordinates? No model benchmark performed. |
| [TwoTone](https://www.sonify.io/product/) | Turning datasets into sound | How much editing does it take to align that sound with an instructor and make the table available? |
| [Rescribe](https://www.cs.cmu.edu/~jbigham/pubs/pdfs/2020/rescribe.pdf) | Automated editing and placement of audio descriptions | Are the original reviewed numbers preserved when fitting to short pauses? |

Combining graph audio, exact tables, a timing report and local WAV rendering is a design choice. No claim of first invention or superiority over those tools is established. The timing baseline is an explicit strategy from [extended description practice](https://www.w3.org/TR/media-accessibility-reqs/), not the best performance that a skilled editor could achieve.

Three prior project patterns informed the tests. [Heard](https://aibuilderschallenge-na.bemyapp.com/) connects results to inspectable source clips, inspiring direct source playback. [Aha!](https://devpost.com/software/aha-v3eoaf) associates instructional visuals with a particular sentence, inspiring exact cue alignment. [Lucid](https://devpost.com/software/lucid-k078qt) separates measurements from repeatable synthetic inputs, inspiring two clearly labeled graph sources. These are workflow references only. No implementation or user results from those projects are claimed.

## Evidence recorded December 21, 2026

| Fixture | Added if always paused | Added by Plotline | Judgment |
|---|---:|---:|---|
| Three ten-second recordings with 5s, 1s and 0s of silence | 9.00 s | 5.28 s | 41.3% less added time. All inserted bytes and nonzero source orders preserved |
| Synthetic astronomy lesson with three spoken cues and traces | 26.30 s | 13.67 s | Original 39.61 s. Export 53.28 s. Checked final PCM bytes for each cue and source segment |
| Room-tone fixture with no expendable zero run | 2.00 s | 2.00 s | No time saved. Full cue inserted during a quieter window |
| Continuously active source | 3.00 s | 3.00 s | No time saved. Forced pause flagged |

The final row is also one member of the three-recording test. Silent durations are engineered fixtures. The percentage refers only to added time, and should not be extrapolated to general recordings. The baseline is the sum of measured cue lengths. No commercial editor or AI assistant was used as a test arm.

- `npm test` runs eight checks including unequal x spacing in the Kepler file, malformed data rejection, reversed trends, constant graphs, a seeded set of 100 timing schedules, precise PCM insertion and the source/edited time mapping.
- `npm run qa` verifies Chromium playback and A/B selection, point navigation, editing the second cue with real data and locally synthesized voice, uploaded CSV validation, removing the last cue and opening all three artifact types. The HTML is opened directly from disk and plays the second graph with its 433 rows. Browser dimensions included 320, 390, 768, 1024 and 1390 CSS pixels. Axe reported zero violations on the desktop and mobile home views, mobile cue editor and export dialog. This is an automated check, not a screen-reader or conformance assessment.
- [Recorded observations and reproduction](research/README.md) documents the NASA data, exact minimum, missing observations and proposed human evaluation. No student interviews, instructor adoption study, independent participant scores or training dataset are claimed.

## Event and delivery

The [brief](https://cosmohacks.devpost.com/), [rules](https://cosmohacks.devpost.com/rules) and [published rubric](https://www.cosmohacks.com/judging.html) were checked on December 21, 2026. Primary target is the College+ student division and applicable overall judging. No sponsor technology requirement was identified for these awards. The Defold game award is out of scope. Workshop bonuses require independent organizer verification and are excluded from this plan.

| Criterion, 20 points each | Evidence to show | Open check |
|---|---|---|
| Creativity | A graph becomes both exact spoken coordinates and a pitch contour in the same recording | Compare author effort with existing tools |
| Functionality | Load data, play the result, open the independent study sheet | Physical mobile and assistive-technology trials |
| Technical implementation | Change one cue, inspect placement and exported sample boundaries | Explain the scheduling heuristic and fallback without assistance |
| Impact and theme fit | Recover a missed graph reference in a student lecture | Ask students to locate the minimum and distinguish repeated dips |
| Presentation | [Timed demonstration](DEMO.md) with an audible source comparison | Review final recording, division announcement, captions and public links |

Tie-break order is impact and theme fit, then functionality, then technical implementation. [Eligibility and AI disclosure](SUBMISSION.md) remain separate.

## Class workflow · second iteration

A successful result requires an instructor to import a recording, associate at least two charts, close the studio, recover the editable project and hand a student an independent file. A missing datum or wrong label must never silently become a measurement. Someone reading the chart should be able to find the source value. This extends the original scope with a camera-based estimate for a single visible line. Camera output is labeled relative to the image and separated from calibrated CSV measurements.

### Community evidence

In a [Royal Society first-person account](https://royalsociety.org/about-us/who-we-are/diversity-inclusion/case-studies/scientists-with-disabilities/wanda-diaz-merced/), a blind astronomer describes struggling to access board work as a student and the importance of independently exploring a dataset. In a [Vision Australia Radio interview](https://www.visionaustralia.org/news/2022-03-23/studio-1-update-blind-astronomer-explores-space-through-sound) the researcher describes teaching blind and low-vision listeners to identify signatures in recordings. These are direct accounts of experience in astronomy. They motivate the design and establish no outcome for this product. Neither source tested or endorsed Plotline.

### What changed and how to check it

| User decision | Mechanism | Observable check |
|---|---|---|
| Does the spoken line identify the time of minimum brightness? | The same PCM prefix feeds both opening buttons. The second appends a spoken answer and a trace from the displayed data | The first clip lasts about 3.85 s. The second completes in 9.94 s. The answer appears after the comparison |
| Where can the graph go? | Quiet runs from 50 ms windows compete with evenly spaced fallback positions. Dynamic programming selects a strictly ordered sequence, preferring quiet candidates, then less uncovered trace time and smaller distance to the anchor. The placement pass uses tone duration as a proxy. The sample renderer rechecks the full voice-plus-tone length | Upload several graphs in file order. Try continuous speech. A teacher must confirm the subject and edit suggested times |
| Which values are spoken? | The locally generated clips spell signed integers and decimal digits. A constant series is announced separately. Unsupported scientific notation prompts a manual alternative. The numeric voice says X and Y. It does not read axis units | Compare a signed decimal to its source table. Choose a recorded explanation to include context. The automated test verifies token sequences and clip bounds. It does not establish perceptual quality |
| Can two tabs overwrite a lesson? | An IndexedDB transaction checks the stored revision and updates the audio blob and metadata together. A conflicting write keeps the draft in memory. Deletion requires the typed title | Reload, duplicate, delete and restore an editable backup. Use a copy to resolve conflicts. Backups retain decoded audio as Float32 samples |
| Can a student verify an orbit estimate? | The downloadable HTML embeds observed points, audio, script and style. Keyboard, pitch and table controls read the same array. Below-threshold groups supply candidate lows. Pinning compares exact coordinates and exports a note | At 99%, four groups occur. The first two low readings are 59.8315 h apart. Threshold choice and missing observations matter. This exercise is not a planet-detection method |

### Reproducible checks

- **qa-class.py** serves the static bundle under a nested prefix, imports an audio file and charts, rejects a malformed chart, adds instructions, attaches a voice clip, reloads, removes and restores the project, and opens the actual student download without networking. The class test uses test fixture audio for attachment mechanics only. Its statement is not a factual caption of that arbitrary chart.
- **qa-listen.py** verifies the comparison using keyboard focus, the NASA measurement in both preview and offline file, and a practice image becoming a relative draft. This exercises a generated practice slide. It provides no physical-camera reliability estimate.
- **projects.test.js** checks backup validation, precise samples, pronunciation tokens and placement. **qa-storage.py** confirmed a stale tab cannot overwrite a newer version and that an editable backup remains available after a simulated storage failure. **qa.py** and **qa-static.py** check the previous playback, voice and import/export paths. No blind-student sessions, educator interviews or real classroom trials have taken place.
- The starter WAV was revised to include the instructor’s question and a shorter description. The current duration table above uses the regenerated files. The three controlled timing fixtures remain unchanged.

## Component credits

[React](https://react.dev/), [Vite](https://vite.dev/), [Lucide](https://lucide.dev/), [DM Sans](https://fontsource.org/fonts/dm-sans), [IBM Plex Mono](https://fontsource.org/fonts/ibm-plex-mono), Windows System.Speech, [Playwright](https://playwright.dev/python/) and [axe-core](https://github.com/dequelabs/axe-core). Package versions are locked in package-lock.json. Font and icon distributions include their own license terms. The demo script, sample charts, graphical layout and procedural tone generator were created for this prototype with substantial AI assistance.
