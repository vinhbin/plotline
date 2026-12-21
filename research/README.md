# From measured starlight to sound

**The graph is measured. The lecture is an illustration.** Choose Kepler in the graph editor to hear telescope data. The starter lesson uses synthetic curves and generated narration. It intentionally differs from the observed scan.

## Why add sound to a lecture?

A [recorded-presentation accessibility preprint](https://arxiv.org/abs/2612.23879) tested edited presentations with 12 blind or low-vision participants. It reports improved comprehension and slide-change detection, alongside timing and prosody complaints. That system trimmed speech. Plotline only consumes digital silence and otherwise extends the recording, which can add time in noisy recordings.

[A Universe of Sound](https://www.frontiersin.org/journals/communication/articles/10.3389/fcomm.2024.1288896/full) collected responses from 3,184 people to NASA sonifications. Self-reported gains motivate a test of the listening experience. Those survey results cannot predict an individual student's ability to read a specific graph. Plotline offers exact numerical inspection alongside pitch.

## Measured data and provenance

- [NASA Kepler mission at STScI MAST](https://archive.stsci.edu/missions-and-data/kepler) · [TrES-2 / KIC 11446443](https://exoplanetarchive.ipac.caltech.edu/overview/KIC%2011446443) · [Original long-cadence FITS file](https://archive.stsci.edu/missions/kepler/lightcurves/0114/011446443/kplr011446443-2009131105131_llc.fits) · [Kepler data product notes](https://exoplanetarchive.ipac.caltech.edu/docs/Kepler_Data_Products_Overview.html).
- From 476 rows, keep the 433 with a zero quality flag and valid time and positive finite corrected flux (PDCSAP_FLUX). Use hours since the first retained observation and divide flux by the median, 406167.375, then multiply by 100. No smoothing or gap filling is applied to the table. The audio renderer connects neighboring measurements across gaps.
- The 231.9696-hour series has a minimum of **98.59230% at 112.7971 hours**. Low readings cluster around hours 53, 113, 172 and 231. Pitch shows relative change within this graph. The pitch interval does not measure the physical size of the planet.
- Run `python research/kepler.py` to fetch the pinned file, check its digest and rebuild `research/Kepler.csv`. The reader is deliberately specific to this archive revision. A changed file fails the check.

These data were collected by the Kepler mission and obtained from the Mikulski Archive for Space Telescopes (MAST). Funding for the Kepler mission is provided by the NASA Science Mission Directorate. The transformed CSV and prototype are independent work.

## Next test

With consent, compare the same recording with spoken coordinates alone and with spoken coordinates plus pitch. Counterbalance graph order and ask listeners for the minimum and repetition interval. Record error, replay count and added listening time. Retain a text alternative regardless of the result. No task study with students has been performed.
