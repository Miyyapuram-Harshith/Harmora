# Local architecture
Next.js App Router renders a TypeScript client with Tailwind. The browser uploads directly to loopback FastAPI to avoid a second server copy. Browser playback uses a local object URL and may lack support for a codec FFmpeg accepts. No database is needed until users opt into saving projects.

POST /v1/transcriptions accepts raw binary with Content-Type application/octet-stream and X-File-Extension set to wav, mp3, flac, m4a, mov or mp4. No paths or remote URLs. Try

```sh
curl --data-binary @clip.wav -H 'Content-Type: application/octet-stream' -H 'X-File-Extension: wav' http://127.0.0.1:8000/v1/transcriptions
```

See http://127.0.0.1:8000/docs for response schema. duration is decoded seconds. Each note has start and end in seconds, midi (60 = C4), activation (mean frame amplitude, uncalibrated) and bends (ordered offsets in thirds of a semitone at model frames). Bends are coarse estimates. Frame timing uses exact window and sample hops after overlap trimming. Do not infer exact ornamentation from them. An empty list means no detections.

Reject oversized input (413 above 200 MiB or 10 minutes decoded), unsupported declarations (415), unreadable or too short audio (422) and concurrent work (429). One worker, one inference slot, cached CPU weights. Stream to a private temporary directory and remove it on exit. FFmpeg decodes only the first audio stream to 22.05 kHz mono PCM with protocol and demuxer restrictions. Upload extension is advisory. Worker thread keeps the event loop responsive.

Keep this service on loopback. CORS is not authentication. Before hosting, isolate decoding and inference in disposable workers with OS resource ceilings, deny network, enforce request deadlines, rate limits, authentication, TLS and crash cleanup. Avoid audio in telemetry. Review FFmpeg binary build flags and distribution obligations.

Future adapters emit independent observations keyed by model hash, timebase and source stem. Store continuous F0 in Hz with voiced mask and original frame times alongside events. Tonic and tuning are versioned hypotheses. User edits reference immutable event IDs. Instrument arrangements derive separately with explicit quantization, range and playability constraints.

## Practice layer
The response adds practice alongside unchanged notes. progression lists exact pitch-class template spans of at least 150 ms. It reports label, root (C = 0), quality, actual MIDI pitches and a separate suggested strum shape. The display groups identical adjacent labels separated by less than 60 ms. No attacks are inferred from gaps. Ambiguous or unsupported harmony is left open. Arpeggios, melody notes against chords, drones and incomplete voicings can defeat this rule. key_candidates lists compatible Western major / natural minor collections when at least six pitch classes occur. These are unranked possibilities, independent of Sa.

attacks groups starts within 60 ms of each first onset. frets and shape use six entries from low E to high e with null for unused strings, 0 for open, or null for the entire array when unresolved. Tab preserves detected octaves and uses up to fret 20. Strum shapes permit revoicing through fret 12 with contiguous strings and the original bass class. Both constrain positive frets to four consecutive positions and four fingers. Independent positions do not guarantee feasible transitions, sustain, bends or original fingering. Preview patterns use an adjustable 4/4 exercise and synthesized tones. No source tempo, picking direction or meter is inferred.

## Provider boundaries
Local Next route POST /api/catalog accepts JSON with service (Spotify or YouTube), q (1–120 characters) and optional cursor. It returns items containing id, title and artist (channel for YouTube), optional next and optional error. Search terms go to the selected provider only. Responses are marked no-store. Spotify client tokens are held in server memory until near expiry. Neither credentials nor files go to the other provider. Provider links open with no referrer. Spotify iframe requests disclose normal browser information and may set cookies after Load player. No iframe events, audio capture, remote downloads, automatic note synchronization, account linking or permanent history are implemented.

Use locally on port 3000. Before public hosting, add abuse controls and quota management, review branding, consent, privacy and platform approvals under the [Spotify policy](https://developer.spotify.com/policy), [widget terms](https://developer.spotify.com/business/documentation/embeds/terms) and [YouTube policies](https://developers.google.com/youtube/terms/developer-policies).

GET /api/trending requests only the [Apple Music India most-played feed](https://rss.marketingtools.apple.com/api/v2/in/music/most-played/10/songs.json). A shared five-minute in-memory cache coalesces concurrent requests. On failure a prior result is explicitly marked stale and expires after 24 hours. Only title, artist, Apple Music link and chart timestamps are returned. No uploaded content is sent.

## Reference comparison and simplified tab
POST /v1/references accepts raw audio/midi (128 KiB, 64 tracks, 5000 completed pitched notes, 600 seconds). Mido 1.3.3 parses type 0/1 PPQ files and tempo events. Channel 10 percussion, sustain pedals, pitch bends and text markers are ignored in this comparison. It returns a separate Practice response. Original audio events and bends remain unchanged. The browser compares chord labels at the selected time without automatic alignment or voting.

Where frets is null, the browser renders individual picks for the original pitches, using the lowest available fret per pitch. For notes outside E2–C6 it selects the nearest playable octave of the same pitch class and labels the signed shift. These columns share a source timestamp, not a measured picking rhythm.

## Song selection and practice
Chart selection calls GET /api/song?id=… with an Apple track ID. The lookup accepts a numeric ID and returns only the matching song's album, duration, genre and track number when available. Other catalog results keep their existing provider metadata. Each selection starts a separate session. Only explicit personal sheet saves write to browser storage. Recording, MIDI, and user sheet remain independent and are not matched automatically.

The sheet transforms chord symbols by semitone and subtracts the guitar capo offset from displayed shapes. The chord diagram search checks exact pitch classes and bass, including reentrant high G tuning on ukulele. It tries contiguous upper strings, frets 0–11, up to four fretted strings and a four-fret span. Missing compact shapes are reported. This is a limited voicing search, not a human playability rating. Diagrams mark fret positions without assigning fingers. The tuner uses normalized squared differences with sub-sample interpolation. It is intended only for clean single-string input. Loop timing uses the browser media clock and is not sample-accurate.

## Written practice scores

The web client keeps authored scores separate from inferred events. The score compiler validates one harmony symbol per bar and counts eighth-note slots before expanding lead and bass-relative chord pitches into seconds. Web Audio schedules oscillator envelopes on its own clock. A short timer reads that clock for visual updates and queues the next loop near the boundary. Background tab throttling may delay loop transitions. Leaving the player closes the audio context.

The same arrangement feeds a type 1 MIDI writer with 480 ticks per quarter. The Python round-trip check reads the generated bytes with mido and compares both channels, event times, meter, track lengths and tempo with the arrangement. This checks serialization fidelity only. The original library does not contribute to model benchmarks.
