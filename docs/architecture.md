# Local architecture
Next.js App Router renders a TypeScript client with Tailwind. The browser uploads directly to loopback FastAPI to avoid a second server copy. Browser playback uses a local object URL and may lack support for a codec FFmpeg accepts. No database is needed until users opt into saving projects.

POST /v1/transcriptions accepts raw binary with Content-Type application/octet-stream and X-File-Extension set to wav, mp3, flac, m4a, mov or mp4. No paths or remote URLs. Try

```sh
curl --data-binary @clip.wav -H 'Content-Type: application/octet-stream' -H 'X-File-Extension: wav' http://127.0.0.1:8000/v1/transcriptions
```

See http://127.0.0.1:8000/docs for response schema. duration is decoded seconds. Each note has start and end in seconds, midi (60 = C4), activation (mean frame amplitude, uncalibrated) and bends (ordered offsets in thirds of a semitone at model frames). Bends are coarse estimates. Frame timing follows Basic Pitch window correction. Do not infer exact ornamentation from them. An empty list means no detections.

Reject oversized input (413 above 20 MiB or 60 seconds decoded), unsupported declarations (415), unreadable or too short audio (422) and concurrent work (429). One worker, one inference slot, cached CPU weights. Stream to a private temporary directory and remove it on exit. FFmpeg decodes only the first audio stream to 22.05 kHz mono PCM with protocol and demuxer restrictions. Upload extension is advisory. Worker thread keeps the event loop responsive.

Keep this service on loopback. CORS is not authentication. Before hosting, isolate decoding and inference in disposable workers with OS resource ceilings, deny network, enforce request deadlines, rate limits, authentication, TLS and crash cleanup. Avoid audio in telemetry. Review FFmpeg binary build flags and distribution obligations.

Future adapters emit independent observations keyed by model hash, timebase and source stem. Store continuous F0 in Hz with voiced mask and original frame times alongside events. Tonic and tuning are versioned hypotheses. User edits reference immutable event IDs. Instrument arrangements derive separately with explicit quantization, range and playability constraints.
