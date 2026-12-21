# Plotline · Devpost draft


**Proposed division** — College/University, subject to student eligibility.

**Tagline** — Hear the shape of a lecture graph. Open the exact numbers when you need them.

## Inspiration

An instructor asks, “See that dip?” The spoken words are in the recording. The missing information is in the curve. A student listening without the slide still needs to find the low point and recognize whether it repeats.

In a [first-person interview with the Royal Society](https://royalsociety.org/about-us/who-we-are/diversity-inclusion/case-studies/scientists-with-disabilities/wanda-diaz-merced/), a blind astronomer recalls missing work written on a classroom board and later gaining an independent way to analyze data through sound. That account suggested a concrete standard for our exercise. Give the student a way to investigate an observation and make a measurement.

A [study of edited presentations with 12 blind or low-vision participants](https://arxiv.org/abs/2612.23879) motivated a narrower question. Can a course assistant add graph information without talking over the instructor or always stopping the recording for the entire description?

## What it does

The opening comparison lets students hear one line from class, then hear the same line with a spoken coordinate and the shape of the curve. An optional exercise uses 433 real observations from NASA Kepler. Students locate drops in brightness, pin a reading, and measure the interval to the next dip. They can challenge their estimate by changing the threshold and reading the original table.

Teachers import a short lecture and multiple charts. Plotline proposes pauses, reads each graph’s extrema using local number clips and lets teachers adjust the placement or record their own explanation. The library autosaves projects in the browser and supports downloadable backups. A camera or photo can also provide an estimate of the shape of one colored curve. The estimate has no axis calibration.

Students can play a WAV on an ordinary audio player. A portable HTML study sheet lets them jump between graphs, replay a single point, compare readings, consult the lecture transcript when provided, and download their own notes. It runs with networking disabled.

## How it was built

React and SVG present a keyboard-operable graph, a waveform and timed cues. Web Audio decodes recordings. A custom oscillator makes x control time and y control pitch. A local sound bank made with Piper supplies prerecorded phrases and numbers. A dynamic program places graph candidates in order, while an independent renderer checks exact sample boundaries. The local Windows version can narrate custom text using System.Speech. The scheduler measures exact cue lengths, reuses digital silence and inserts extra time where needed. It keeps separate source and output timestamps. Tests verify the exported PCM bytes against the source and cue audio.

## A result and a limitation

For three controlled recordings and a three-second cue in each, stopping for every cue adds nine seconds. Plotline added 5.28 seconds in total. In the synthetic astronomy lesson, the three full cues would add 26.30 seconds. The rendered track added 13.67 seconds. Recordings with room tone may save no time. These tests show what the editor does to the audio. They do not measure student learning.

The hardest case is a cue in continuous speech. Plotline shows where it had to pause and lets the author adjust that point. A next step would compare spoken coordinates alone with coordinates plus a pitch trace in a consented study with blind and low-vision students.

## AI assistance and credits

OpenAI Codex substantially assisted this project, including concept development, source review, interface design, code generation, the audio algorithm, example script, synthetic data, debugging, tests and these draft materials. It also assisted with the Kepler data transformation. Edit this disclosure to describe all additional human and AI contributions accurately. Do not imply solely human authorship.

The running app generates its pitch and descriptive templates with deterministic code. The static build includes coordinate speech, pitch synthesis, recorded narration and editable written descriptions. The camera trace uses image processing to estimate relative shape. See the [recording credits](public/NOTICE.txt). There is no runtime generative model. The original sample is an illustration, and the optional observed data comes from [NASA Kepler and MAST](research/README.md). See [the component and prior-art credits](PLAN.md).

## Before any submission

- [ ] Confirm every participant is an eligible student aged 13+ in the College+ division, located in a permitted country or territory. List the real team members and their actual contributions. One to four students, same division, one team and one final project per participant.
- [ ] Verify student ownership, understanding of every material part and AI disclosure. Review and make the work your own before considering a submission. If uncertain about the extent of AI help, check with organizers. No participant authorship or eligibility is certified by this draft.
- [ ] Confirm the build falls inside December 19, 2026, 10 a.m. CST to January 18, 2027, 4 p.m. CST. Identify prior work and third-party material. A substantially identical prior entry is ineligible. Preserve authentic Git history. Check voice and other redistribution terms before publication.
- [ ] Register on Devpost, join the event Discord and set division and country for prize eligibility. A public code repository is a condition of entry. [Source](https://github.com/vinhbin/plotline) and [browser demo](https://vinhbin.github.io/plotline/).
- [ ] Record or review the final 2–3 minute demo. State **College/University** at the very beginning. Show the problem, project and implementation. Verify links in a signed-out browser. Include the video and repository in Devpost.
- [ ] Submit by **January 18, 2027 at 4 p.m. CST**. Any eligible workshop records are due at the same time. No bonus points are claimed. Registration, video and submission are not completed by this draft.

Consult the [event brief](https://cosmohacks.devpost.com/), [rules](https://cosmohacks.devpost.com/rules) and [rubric](https://www.cosmohacks.com/judging.html) before entering.
