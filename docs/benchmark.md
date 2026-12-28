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

## Six-chord audio smoke test
Run the chord_check module with the same model and locked environment. The original demo web/public/chords.wav contains six 1.2 s harmonic triads, spaced 1.5 s apart. Compare the exact chord and bass at the annotated center of each through the upload API. No label counts as a miss.

| Seconds | Reference | Estimated |
|---|---|---|
| 0.9 | C | unresolved |
| 2.4 | Em | Em |
| 3.9 | F | F |
| 5.4 | G | G |
| 6.9 | Am | Am |
| 8.4 | C/E | C/E |

5 of 6 midpoint matches. The initial C attack included an extra D5 estimate. F and G had only short matched spans. This does not measure boundary accuracy or penalize all extra labels. The earlier 27-note evaluation is unchanged and excludes these chords. Unit tests check exact reference inversions and sampled tab round trips, plus pitch-class and bass consistency of available strum shapes across supported templates. Neither the original instrument positions nor strokes can be validated from this fixture.

Chord study WAV SHA-256 is d5f6c8730472fb7a423adec5a45e771b66fbf3bb2e002ed9fcf708134248d286. All 14 tests passed. Browser checks exercised both themes, keyboard selection, piano preview and the practice rhythm controls.

## Long recording regression
At 600 seconds the upstream rounded frame-rate trim returned only two notes for the Leaps fixture placed after 594.7 seconds of silence. The adapter now measures each retained frame from the true input window stride (audio window minus 30 FFT hops) and local hop offset. It keeps Basic Pitch thresholds and bend bins. The 26,460,044-byte end-of-file test matched all six reference notes within 50 ms onset and 120 ms offset tolerances. This checks tail retention, not sustained full-song load. Boundary tests accept 600 seconds and reject 600.1 seconds, with separate declared-length and streaming size guards.

After this change the original four clips still gave 27 references, 27 estimates and 27 strict matches. Mean absolute errors were 3.32 ms onset and 36.58 ms offset. The six-chord midpoint result remained 5/6. Run the tests and benchmark as in README and run node --experimental-strip-types --test *.test.mjs from web for chart and catalog checks.

## Practice controls
The web tests check pitch classes and actual bass for generated guitar and ukulele diagrams, key and capo changes, sheet parsing, and catalog ID filtering. The tuner test covers six isolated synthesized strings at 44.1, 48 and 96 kHz, each detuned by +13 cents. All 18 estimates fell within one cent of the expected offset. The silence tests returned no pitch. No microphone, background noise or real guitar accuracy is established by this test.
