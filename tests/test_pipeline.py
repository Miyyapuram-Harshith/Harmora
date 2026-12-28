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


@pytest.mark.parametrize("seconds,status", [(0.1, 422), (1, 200), (61, 413)])
def test_duration(client, seconds, status):
    buf = BytesIO()
    sf.write(buf, np.zeros(round(seconds * main.RATE)), main.RATE, format="WAV")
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
