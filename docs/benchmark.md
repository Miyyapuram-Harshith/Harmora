# Evaluation protocol
Run the README benchmark from the root. Generate original harmonic tones with a known schedule, silence between attacks and fixed envelopes. Send PCM WAV through the actual FastAPI route in process, including FFmpeg. No reference information enters inference. Use mir_eval one-to-one matching within 50 cents (absolute pitch, no octave folding) and 50 ms onset. Strict matches also require offset error at most the larger of 50 ms and 20% of reference duration. Micro-average matches over clips. Precision = matches / predictions, recall = matches / references, F1 = twice matches / (predictions + references). Report counts, misses and extras. Never tune on this regression set.

Synthetic fixtures check plumbing and simple pitch and timing only. For real evaluation, secure explicit rights and log hashes, devices, tuning and annotator agreement. Two independent musicians mark notes, silence, glides, F0, Sa, beat cycles, chords and uncertain boundaries. Adjudicate disagreements and freeze versioned references. Split by composition, performer and session before tuning. Stratify Telugu, Hindi, Tamil and other languages separately from Carnatic, Hindustani and Western traditions, voice, instrument, noise and polyphony. Publish coverage, abstentions and track-bootstrap intervals.

Measure voiced frame cents error and 25/50-cent recall, voicing F1, slide endpoints and vibrato rate, onset/offset residuals, tonic cents, chord duration accuracy, beat F1 and cycle alignment. Evaluate separation on authorized stems with SI-SDR and downstream event deltas. For every adapter lock weights, dependencies, hardware, thresholds and failures. Fit calibration on held-out validation labels for strict event matches and report reliability bins, Brier score and ECE on untouched test data. Compare fusion by paired track differences only after all single baselines. Score arrangements separately with players.

## Measured baseline
Local macOS arm64, Python 3.11.18, Basic Pitch 0.4.0 ICASSP 2022, ONNX Runtime 1.32.0 CPU, FFmpeg 9.0. Weight SHA-256 is 2c3c1d144bfa61ad236e92e169c13535c880469a12a047d4e73451f2c059a0ec. Default onset 0.5, frame 0.3 and minimum length 127.7 ms, multiple pitch bends enabled. Mono 22,050 Hz PCM16. Exact synthesis and scoring in backend/benchmark.py. The bundled Leaps demo is the same generated fixture.

| Clip | Reference | Predictions | Pitch + onset | Strict | Elapsed s |
|---|---:|---:|---:|---:|---:|
| Rapid, 120 ms tones | 8 | 8 | 8 | 8 | 0.450 |
| Leaps | 6 | 6 | 6 | 6 | 0.103 |
| Registers | 7 | 7 | 7 | 7 | 0.101 |
| Dyads | 6 | 6 | 6 | 6 | 0.083 |

Both rules gave precision, recall and F1 of 1.000 with zero extras or misses. Matched mean absolute error was 3.98 ms for attacks and 37.34 ms for releases. The tolerance allows real timing errors. These four related fixtures share a timbre and cannot estimate accuracy for songs, ornamentation or any musical tradition. Elapsed times are a single run including synthesis and in-process HTTP with populated library caches. An earlier first request on Leaps took 8.936 s. No network or browser latency is measured.

## Verification and blockers
Ten pytest cases passed including transcodes and video tracks in MP4 and MOV. Next production build and strict TypeScript check passed. Browser smoke test returned six events for Leaps and rendered C-relative swaras. Browser codec coverage and mobile accessibility remain unverified. Basic Pitch emits backend availability warnings. resampy uses deprecated pkg_resources, so setuptools is pinned. Starlette warns about the httpx test client dependency. The local FFmpeg build has GPL enabled. Review distribution before packaging.

No independent expert-annotated recordings or cleared commercial corpus were supplied. Other adapters have a source review only. Calibration, continuous pitch accuracy and comparative model rankings remain unresolved. Do not publish a general accuracy percentage.
