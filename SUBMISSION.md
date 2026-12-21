# Plotline · Devpost draft

[Working demo](https://vinhbin.github.io/plotline/) / [Source](https://github.com/vinhbin/plotline)

**Proposed division** — College/University, subject to student eligibility.

**Tagline** — Hear the shape of a lecture graph. Open the exact numbers when you need them.

## Inspiration

An instructor says “look at this dip.” The spoken words are in the recording. The missing information is in the curve. A student listening without the slide still needs to find the low point and recognize whether it repeats.

A [study of edited presentations with 12 blind or low-vision participants](https://arxiv.org/abs/2612.23879) motivated a narrower question. Can a course assistant add graph information without talking over the instructor or always stopping the recording for the entire description?

## What it does

The author selects a lecture and pairs a time with two columns of data. Plotline draws the graph, proposes a factual description of its extremes on request, and lets the author review or rewrite the wording. Pitch follows the line. The assistant can compare the source with the described recording and inspect exactly where the editor added time.

Students can play the WAV on an ordinary audio player. A portable HTML study sheet lets them jump directly to a graph and open the underlying table. The sample starts with synthetic curves. One click in the editor loads a separate set of 433 [NASA Kepler observations](research/README.md) for TrES-2.

## How it was built

React and SVG present a keyboard-operable graph, a waveform and timed cues. Web Audio decodes recordings. A custom oscillator makes x control time and y control pitch. The web demo ships with prerecorded Piper narration for the examples. The local Windows version can narrate custom text using System.Speech. The scheduler measures exact cue lengths, reuses digital silence and inserts extra time where needed. It keeps separate source and output timestamps. Tests verify the exported PCM bytes against the source and cue audio.

## A result and a limitation

For three controlled recordings and a three-second cue in each, stopping for every cue adds nine seconds. Plotline added 5.28 seconds in total. In the synthetic astronomy lesson, the three full cues would add 29.19 seconds. The rendered track added 13.67 seconds. Recordings with room tone may save no time. These tests show what the editor does to the audio. They do not measure student learning.

The hardest case is a cue in continuous speech. Plotline shows where it had to pause and lets the author adjust that point. A next step would compare spoken coordinates alone with coordinates plus a pitch trace in a consented study with blind and low-vision students.

## AI assistance and credits

OpenAI Codex substantially assisted this project, including concept development, source review, interface design, code generation, the audio algorithm, example script, synthetic data, debugging, tests and these draft materials. It also assisted with the Kepler data transformation. Edit this disclosure to describe all additional human and AI contributions accurately. Do not imply solely human authorship.

The running app generates its pitch and descriptive templates with deterministic code. On the hosted demo, custom descriptions are written in the study sheet and the graph plays as a pitch trace. See the [recording credits](public/NOTICE.txt). There is no runtime generative model. The original sample is an illustration, and the optional observed data comes from [NASA Kepler and MAST](research/README.md). See [the component and prior-art credits](PLAN.md).

## Before any submission

- [ ] Confirm every participant is an eligible student aged 13+ in the College+ division, located in a permitted country or territory. List the real team members and their actual contributions. One to four students, same division, one team and one final project per participant.
- [ ] Verify student ownership, understanding of every material part and AI disclosure. Review and make the work your own before considering a submission. If uncertain about the extent of AI help, check with organizers. No participant authorship or eligibility is certified by this draft.
- [ ] Confirm the build falls inside December 19, 2026, 10 a.m. CST to January 18, 2027, 4 p.m. CST. Identify prior work and third-party material. A substantially identical prior entry is ineligible. Preserve authentic Git history. Check voice and other redistribution terms before publication.
- [ ] Register on Devpost, join the event Discord and set division and country for prize eligibility. Check that the public repository includes the intended source revision.
- [ ] Record or review the final 2–3 minute demo. State **College/University** at the very beginning. Show the problem, project and implementation. Verify links in a signed-out browser. Include the video and repository in Devpost.
- [ ] Submit by **January 18, 2027 at 4 p.m. CST**. Any eligible workshop records are due at the same time. No bonus points are claimed. The public repository and demo are live. Account actions and submission remain pending.

Consult the [event brief](https://cosmohacks.devpost.com/), [rules](https://cosmohacks.devpost.com/rules) and [rubric](https://www.cosmohacks.com/judging.html) before entering.
