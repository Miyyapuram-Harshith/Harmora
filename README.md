# Harmora
**Music, understood.**

Local research prototype for turning short authorized clips into timestamped note estimates. No account, cloud inference or persistent library. A note estimate describes the signal. It is not a fingering or arrangement.

## Local start
Use native arm64 Python 3.11 via uv and Node 22+ with npm. From the repository root run

```sh
uv venv --python 3.11
uv pip sync requirements.lock
.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

In another terminal run

```sh
cd web
npm ci
npm run dev
```

Open http://127.0.0.1:3000 and choose a recording you own or may analyze. First inference can take longer while libraries initialize. The lock deliberately selects ONNX Runtime instead of Basic Pitch’s platform defaults. Warnings about missing TensorFlow, TFLite and CoreML are expected. No separate FFmpeg install is required.

## Check
```sh
.venv/bin/python -m pytest -q
.venv/bin/python -m backend.benchmark
(cd web && npm run build)
```

See [architecture and API](docs/architecture.md), [research](docs/research.md), [evaluation](docs/benchmark.md) and [roadmap](docs/roadmap.md). Local use only. Commercial rights and public deployment controls remain open.

## Current scope
Use **Try a synthetic melody** to run the bundled WAV through the local server. Select a note to seek or choose Sa for chromatic Hindustani shorthand. Sa is manual. No scale snapping, instrument assignment or automatic raga analysis is applied. The note table shows raw model activation. Pitch bend bins are available in the API. See the [measured results and limitations](docs/benchmark.md#measured-baseline).

This checkout also has an ignored local uv executable at .tools/bin/uv. With dependencies already installed you can skip setup and start the two servers directly. The built UI runs with npm start from web.

## Instrument practice
Choose **Try a chord study** or upload a clip. Click a chord to seek, slow the source to 0.5× and pause to inspect the keys. In Guitar, select a time in the six-line tab to replay the attack. Choose a practice pattern and tempo and use **Hear one bar** when a chord shape is available. The previews are synthesized exercises. For a single melody the tab and piano work without accompanying chords.

Run `.venv/bin/python -m backend.chord_check` for the independent harmony smoke test. The [benchmark report](docs/benchmark.md) records its missed chord. Rebuild both services together when updating from the earlier API.
