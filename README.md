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

## Spotify and YouTube
Use **Find a song**. Paste an https://open.spotify.com track, playlist or album link and select **Load player**. The official widget handles logins, previews and availability. Close it to return to local audio. For YouTube, paste a video URL and follow the external link. You can also enter a title and choose **Search on Spotify** or **Search on YouTube** without keys.

For notes, upload your own authorized recording of the same version. The player and the local transcription are independent. Harmora does not know whether they match. The Spotify view allows manual reading of timestamps, chords and tab with all Harmora audio controls disabled. YouTube playback remains in its own tab. No stream audio enters inference. Notes only cover the uploaded clip, currently up to 10 minutes.

### Optional in-app search
Configure only the providers you use in the ignored file web/.env.local. Restart Next after changes. Keep credentials server-side and never paste them in chat or commit them.

- Spotify uses [client credentials](https://developer.spotify.com/documentation/web-api/tutorials/client-credentials-flow). Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET from your developer app and SPOTIFY_MARKET to a two-letter uppercase market such as IN. This is catalog search, without personal library access.
- YouTube uses [Data API v3 search](https://developers.google.com/youtube/v3/docs/search/list). Enable it and set YOUTUBE_API_KEY with API restrictions. Search filters for music videos using strict SafeSearch.

Search returns up to ten items at a time and depends on the provider's availability, market, permissions and quotas. No complete catalog is downloaded. Run the catalog tests from web with Node 22.18+ using `node --experimental-strip-types --test catalog.test.mjs`. These tests use simulated provider responses. See [data flow](docs/architecture.md) for privacy details.

## Larger uploads and charts
The local uploader accepts up to 200 MiB and ten minutes of decoded audio per request. Long, dense performances can take longer to process. On the home page the Apple Music India most-played list shows the top five, expandable to ten. The visible page checks for changes every five minutes. The displayed time is the feed timestamp in IST. These are popularity rankings, not instantaneous play counts. No catalog credentials are needed. Select a song to open its workspace and find the Apple Music link.

### Simple guitar tabs and piano keys
Both instrument views include a time-ordered list. Each row pairs suggested string-fret positions with piano pitches in the same order. For example, e-5 is A4 and D-4 is F♯3. E is low E, e is high E, 0 is open. If no simultaneous fingering fits, → separates individual picks and ↑ or ↓ indicates a guitar-only octave shift. The + sign groups notes starting within 60 ms. This view omits bends, sustains and original string attribution. Use the detailed transcription for individual start and end times.

### Comparing chord references
After transcription, select **Add MIDI reference**. Choose an authorized [Chordify time-aligned MIDI export](https://support.chordify.net/hc/en-us/articles/360002164538-How-to-use-Premium-features) or a pitched MIDI from another source. Use the same performance and start time. Add up to three and switch between them and Harmora to inspect piano notes, chords and guitar suggestions. Files are processed in memory on the local server. No website login, automated retrieval or score fusion is performed. A reference may contain accompaniment only and is not verified ground truth.

## Song workspace
Select a chart entry or provider search result. Apple Music chart selections show the available artist, chart position, genre, date and matching album details. Raw links may only identify the provider. Open a matching authorized audio file, load MIDI directly, or write a personal sheet. No provider audio, lyrics or tabs are retrieved for analysis. The upload and listing are associated by the user.

- **Recording** supports speed, A/B looping (set endpoints during playback), section markers, tap tempo and automatic chord following. BPM from tapping is your estimate. Use the chord study demo on the home page for a quick tour.
- **MIDI** allows inspection of a score without audio. Time-aligned comparison remains available after an upload.
- **Write chords** accepts symbols separated by spaces or bars. Put a section name in brackets on its own line. For words, start a line with a bracketed chord and insert more bracketed symbols at changes. Follow bars runs a silent four-beat practice grid. The optional local save stores only your source text and practice BPM in this browser for the song URL. Remove saved copy deletes that record. Unsaved work is temporary.
- **Chord sheet** controls change only the displayed arrangement. Capo affects guitar shapes. Simplification drops extensions and bass inversions. Edit a cue while paused. Edits are temporary and independent of the saved text, reference data, detailed practice view and audio. Use All shapes to see the diagrams, then Print / PDF to open your browser's print dialog.
- **Tuner** requests microphone access only on demand. It estimates one isolated open string at A4 = 440 Hz in the browser. Stop the microphone after tuning. No samples are saved or uploaded.

Run the web suite with `cd web && node --experimental-strip-types --test *.test.mjs`.

## Practice library

Choose **Browse practice library** and **Show all 14 scores**. These original eight-bar exercises play locally without a recording, API key or model. Select a note to cue playback. Mute the melody to play along with sustained chords, or enable the metronome and one-bar count-in. Set first and last bars and enable **Loop bars** to raise the tempo by up to 10 BPM per pass, capped at 180. Pressing play starts a new pass at the chosen base tempo.

Each note shows its piano pitch, a standard-tuning guitar position and a chromatic Hindustani swara relative to the listed Sa. Strumming patterns are exercises. Chord sheet edits, capo and transposition affect the displayed sheet only. **Original MIDI** exports both written parts at the original tempo.

Use **Import MIDI** for your authorized MIDI files or **Import chord sheet** for UTF-8 text up to 16,000 characters and 64,000 bytes. Supported examples include plain chord rows, bracketed section names and basic ChordPro lines beginning with a bracketed chord. Remove directives before importing. Text sheets assign one four-beat practice bar per chord. No Ultimate Guitar or Chordify catalogs are bundled or scraped.

Run the score checks from the repository root with Node 22.18+ and the locked Python environment.

```sh
(cd web && node --experimental-strip-types --test *.test.mjs)
.venv/bin/python tests/check_scores.py
```

## Telugu songs and search visibility

Developed by MultiCodeStudio. The collection at `/telugu` contains six original exercises with Telugu text, one phrase per bar. Playback is instrumental. The tab and melody grids share one set of pitches. Each fret begins at an eighth-note slot. The melody and MIDI carry note durations.

All 14 scores have static URLs under `/songs/`. Set `HARMORA_SITE_URL` to the public HTTPS origin before building for deployment. Without it, Harmora omits absolute canonical links and sitemap entries to avoid advertising a test domain. Public pages include titles, descriptions and social metadata. Searches, uploaded recordings and private drafts have no public detail routes. AdSense is disabled.

To check the public HTML offline, run this in web using a reserved test domain only for the test build.

```sh
HARMORA_SITE_URL=https://harmora.example npm run build
HARMORA_SITE_URL=https://harmora.example node check-seo.mjs
```
