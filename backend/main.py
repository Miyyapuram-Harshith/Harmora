import asyncio
from pathlib import Path
import subprocess
from struct import error as StructError
from tempfile import TemporaryDirectory

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from imageio_ffmpeg import get_ffmpeg_exe
import soundfile as sf
from starlette.concurrency import run_in_threadpool
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .engine import BasicPitch, Transcription
from .practice import Practice, practice
from .reference import read_reference


app = FastAPI(title="Harmora")
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost", "testserver"])
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:3000", "http://localhost:3000"],
    allow_methods=["POST"],
    allow_headers=["Content-Type", "X-File-Extension"],
)
LIMIT = 200 * 1024**2
MAX_SECONDS = 600
RATE = 22050
slot = asyncio.Lock()
adapter = BasicPitch()


def analyze(source: Path) -> Transcription:
    wav = source.with_suffix(".wav")
    args = [
        get_ffmpeg_exe(), "-nostdin", "-v", "error", "-xerror",
        "-protocol_whitelist", "file", "-format_whitelist", "wav,flac,mp3,mov",
        "-threads", "2", "-i", str(source), "-map", "0:a:0",
        "-map_metadata", "-1", "-t", str(MAX_SECONDS + 1), "-ac", "1", "-ar", str(RATE),
        "-c:a", "pcm_s16le", str(wav),
    ]
    try:
        subprocess.run(args, timeout=90, check=True, capture_output=False,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        duration = sf.info(wav).duration
    except (subprocess.SubprocessError, sf.LibsndfileError):
        raise HTTPException(422, "Could not decode the first audio track.") from None
    if duration > MAX_SECONDS:
        raise HTTPException(413, "Choose a clip up to 10 minutes.")
    if duration < 0.25:
        raise HTTPException(422, "Choose at least 0.25 seconds of audio.")
    samples, _ = sf.read(wav, dtype="int16")
    notes = adapter.infer(wav) if samples.any() else []
    return Transcription(model=adapter.name, duration=duration, notes=notes, practice=practice(notes))


@app.post("/v1/transcriptions", openapi_extra={
    "requestBody": {"required": True, "content": {
        "application/octet-stream": {"schema": {"type": "string", "format": "binary"}}
    }}
})
async def transcribe(request: Request) -> Transcription:
    ext = request.headers.get("x-file-extension", "").lower()
    if (ext not in {"wav", "mp3", "flac", "m4a", "mov", "mp4"}
            or request.headers.get("content-type") != "application/octet-stream"):
        raise HTTPException(415, "Unsupported upload format.")
    length = request.headers.get("content-length")
    if length and length.isdecimal() and (len(length) > 12 or int(length) > LIMIT):
        raise HTTPException(413, "Choose a file up to 200 MiB.")
    if slot.locked():
        raise HTTPException(429, "A clip is already processing. Try again shortly.")
    async with slot:
        with TemporaryDirectory(prefix="harmora-") as directory:
            source = Path(directory) / "input.bin"
            with source.open("wb") as output:
                async for chunk in request.stream():
                    if output.tell() + len(chunk) > LIMIT:
                        raise HTTPException(413, "Choose a file up to 200 MiB.")
                    output.write(chunk)
            if not source.stat().st_size:
                raise HTTPException(422, "Empty recording.")
            return await run_in_threadpool(analyze, source)


@app.post("/v1/references")
async def reference(request: Request) -> Practice:
    if request.headers.get("content-type") != "audio/midi":
        raise HTTPException(415, "Choose a MIDI reference.")
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > 131072:
            raise HTTPException(413, "Choose a MIDI file up to 128 KiB.")
        data.extend(chunk)
    try:
        return await run_in_threadpool(read_reference, bytes(data))
    except (StructError, ValueError, TypeError, OverflowError, IndexError, KeyError, OSError, EOFError):
        raise HTTPException(422, "Use a complete type 0 or 1 pitched MIDI file up to 10 minutes and 5,000 notes.") from None
