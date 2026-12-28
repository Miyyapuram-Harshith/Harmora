"""Original synthesized fixtures. All reference intervals are in seconds."""
from io import BytesIO
from time import perf_counter

from fastapi.testclient import TestClient
import mir_eval
import numpy as np
import soundfile as sf

from .main import app, RATE

HEADERS = {"Content-Type": "application/octet-stream", "X-File-Extension": "wav"}
ROUTE = "/v1/transcriptions"
CASES = {
    "rapid": [(p, .2 + i * .15, .32 + i * .15) for i, p in enumerate([65, 66, 65, 72, 68, 68, 63, 61])],
    "leaps": [(p, .3 + i * .8, .9 + i * .8) for i, p in enumerate([60, 67, 63, 71, 66, 62])],
    "registers": [(p, .4 + i * .7, .9 + i * .7) for i, p in enumerate([52, 59, 64, 73, 69, 57, 53])],
    "dyads": [(p, .3 + i, 1.1 + i) for i, pair in enumerate([(55, 64), (61, 68), (58, 65)]) for p in pair],
}


def hz(p):
    return 440 * 2 ** ((p - 69) / 12)


def synth(events):
    samples = np.zeros(round((max(e[2] for e in events) + .4) * RATE))
    for pitch, start, end in events:
        part = samples[round(start * RATE):round(end * RATE)]
        t = np.arange(len(part)) / RATE
        envelope = np.minimum(1, np.minimum(t / .015, t[::-1] / .04))
        phase = 2 * np.pi * hz(pitch) * t
        part += .28 * envelope * (np.sin(phase) + .3*np.sin(2*phase) + .12*np.sin(3*phase))
    buf = BytesIO()
    sf.write(buf, samples, RATE, format="WAV", subtype="PCM_16")
    return buf.getvalue()


def arrays(events):
    return (np.array([(a, b) for _, a, b in events]).reshape(-1, 2),
            np.array([hz(p) for p, _, _ in events]))


def evaluate(client, events, residuals=None):
    response = client.post(ROUTE, content=synth(events), headers=HEADERS)
    response.raise_for_status()
    est = [(n["midi"], n["start"], n["end"]) for n in response.json()["notes"]]
    pairs = [mir_eval.transcription.match_notes(
        *arrays(events), *arrays(est), offset_ratio=ratio
    ) for ratio in (None, .2)]
    if residuals is not None:
        for i, j in pairs[0]:
            residuals.append(np.abs(np.subtract(events[i][1:], est[j][1:])) * 1000)
    counts = list(map(len, pairs))
    return np.array([len(events), len(est), *counts])


if __name__ == "__main__":
    errors = []
    total = np.zeros(4, dtype=int)
    with TestClient(app) as client:
        print("case reference estimated onset strict seconds")
        for name, events in CASES.items():
            start = perf_counter()
            row = evaluate(client, events, errors)
            total += row
            print(name, *row, round(perf_counter() - start, 3))
    ref, est, *matches = total
    print("total", *total)
    for name, m in zip(("onset", "strict"), matches):
        print(name, "P/R/F1", m / est if est else 0, m / ref, 2*m / (ref + est))
    if errors:
        print("Onset and offset MAE (ms)", np.mean(errors, axis=0))
