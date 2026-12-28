"""Original block chord exercise with annotated bass, attacks and releases."""
from fastapi.testclient import TestClient

from .benchmark import HEADERS, ROUTE, app, synth

REFERENCE = [
    ("C", (48, 52, 55)), ("Em", (52, 55, 59)), ("F", (53, 57, 60)),
    ("G", (55, 59, 62)), ("Am", (45, 48, 52)), ("C/E", (52, 55, 60)),
]
EVENTS = [(p, .3 + i * 1.5, 1.5 + i * 1.5)
          for i, (_, pitches) in enumerate(REFERENCE) for p in pitches]


def check():
    with TestClient(app) as client:
        response = client.post(ROUTE, content=synth(EVENTS), headers=HEADERS)
        response.raise_for_status()
        return response.json()["practice"]


if __name__ == "__main__":
    data = check()
    matches = 0
    for i, (label, _) in enumerate(REFERENCE):
        t = .9 + i * 1.5
        observed = [c["label"] for c in data["progression"] if c["start"] <= t < c["end"]]
        print(t, label, observed)
        matches += observed == [label]
    print("midpoint matches", matches, "/", len(REFERENCE))
    print(data)
