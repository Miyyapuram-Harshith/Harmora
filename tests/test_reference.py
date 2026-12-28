from io import BytesIO

from fastapi.testclient import TestClient
from mido import Message, MetaMessage, MidiFile, MidiTrack

from backend.main import app

client = TestClient(app)
url = "/v1/references"
headers = {"content-type": "audio/midi"}


def test_tempo_and_pitched_reference():
    midi = MidiFile(ticks_per_beat=480)
    tempo = MidiTrack([MetaMessage("set_tempo", tempo=500000),
                       MetaMessage("set_tempo", time=480, tempo=1000000)])
    track = MidiTrack([Message("note_on", note=36, channel=9)])
    for i, pitch in enumerate([60, 64, 67]):
        track.append(Message("note_on", note=pitch, time=480 if i == 0 else 0))
    for i, pitch in enumerate([60, 64, 67]):
        track.append(Message("note_on", note=pitch, velocity=0, time=480 if i == 0 else 0))
    midi.tracks.extend([tempo, track])
    data = BytesIO()
    midi.save(file=data)
    result = client.post(url, headers=headers, content=data.getvalue())
    assert result.status_code == 200
    chord, = result.json()["progression"]
    assert (chord["label"], chord["start"], chord["end"]) == ("C", .5, 1.5)
    assert result.json()["attacks"][0]["pitches"] == [60, 64, 67]


def test_reference_limits():
    assert client.post(url, content=b"bad").status_code == 415
    assert client.post(url, headers=headers, content=b"bad").status_code == 422
    assert client.post(url, headers=headers, content=bytes(131073)).status_code == 413
