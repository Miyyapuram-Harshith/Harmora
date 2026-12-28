from io import BytesIO
import subprocess

import numpy as np
import pytest
import soundfile as sf
from fastapi.testclient import TestClient
from imageio_ffmpeg import get_ffmpeg_exe

from backend import main
from backend.benchmark import CASES, HEADERS, ROUTE, evaluate, synth


@pytest.fixture(scope="module")
def client():
    with TestClient(main.app) as session:
        yield session


def test_melody(client):
    ref, est, onset, strict = evaluate(client, CASES["leaps"])
    assert ref == 6 and est >= 5 and onset >= 5 and strict >= 4


@pytest.mark.parametrize("extension", ["mp3", "flac", "m4a", "mp4", "mov"])
def test_formats(client, tmp_path, extension):
    path = tmp_path / ("clip." + extension)
    video = (["-f", "lavfi", "-i", "color=black:s=64x64:r=1:d=6", "-c:v", "mpeg4"]
             if extension in {"mov", "mp4"} else [])
    subprocess.run([get_ffmpeg_exe(), "-v", "error", "-i", "pipe:0", *video, str(path)],
                   input=synth(CASES["leaps"]), check=True)
    res = client.post(ROUTE, content=path.read_bytes(),
                      headers={**HEADERS, "X-File-Extension": extension})
    assert res.status_code == 200, res.text
    assert any(n["midi"] == 67 for n in res.json()["notes"])


@pytest.mark.parametrize("seconds,status", [(0.1, 422), (1, 200), (61, 200), (600, 200), (600.1, 413)])
def test_duration(client, seconds, status):
    buf = BytesIO()
    sf.write(buf, np.zeros(round(seconds * main.RATE), dtype=np.int16), main.RATE, format="WAV")
    res = client.post(ROUTE, headers=HEADERS, content=buf.getvalue())
    assert res.status_code == status
    if status == 200:
        assert res.json()["notes"] == []


def test_rejections(client, monkeypatch):
    assert client.post(ROUTE, content=b"abc").status_code == 415
    for data in (b"", b"not music"):
        assert client.post(ROUTE, content=data, headers=HEADERS).status_code == 422
    monkeypatch.setattr(main, "LIMIT", 5)
    assert client.post(ROUTE, content=b"123456", headers=HEADERS).status_code == 413

def test_size_guards(client, monkeypatch):
    assert main.LIMIT == 200 * 1024**2
    response = client.post(ROUTE, content=b"x", headers={
        **HEADERS, "content-length": str(main.LIMIT + 1)})
    assert response.status_code == 413
    monkeypatch.setattr(main, "LIMIT", 8)
    assert client.post(ROUTE, content=iter([b"1234", b"56789"]), headers=HEADERS).status_code == 413


def test_end_of_ten_minute_upload(client):
    audio = np.zeros(600 * main.RATE, dtype=np.int16)
    clip, _ = sf.read(BytesIO(synth(CASES["leaps"])), dtype="int16")
    audio[-len(clip):] = clip
    buf = BytesIO()
    sf.write(buf, audio, main.RATE, format="WAV")
    assert len(buf.getvalue()) > 20 * 1024**2
    response = client.post(ROUTE, content=buf.getvalue(), headers=HEADERS)
    assert response.status_code == 200
    notes = response.json()["notes"]
    offset = 600 - len(clip) / main.RATE
    for pitch, start, end in CASES["leaps"]:
        assert any(n["midi"] == pitch and abs(n["start"] - offset - start) <= .05
                   and abs(n["end"] - offset - end) <= .12 for n in notes), notes
