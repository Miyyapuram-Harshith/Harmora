from backend.chord_check import REFERENCE, check
from backend.engine import Note
from backend.practice import SHAPES, TUNING, fingering, practice, strum_shape


def analyze(pitches):
    return practice([Note(start=0, end=1, midi=p, activation=.5, bends=[]) for p in pitches])


def test_templates_and_inversions():
    for label, pitches in REFERENCE:
        chord, = analyze(pitches).progression
        assert chord.label == label
        assert chord.shape
    assert analyze([55, 59, 62, 65]).progression[0].label == "G7"
    assert not analyze([60, 67]).progression
    assert not analyze([60, 61, 65, 70]).progression
    assert not analyze([60, 64, 67]).key_candidates


def test_exact_tab():
    for pitches in [(40, 47, 52, 55, 59, 64), (60,), (64, 64), (48, 52, 55)]:
        frets = fingering(pitches)
        assert sorted(b + f for b, f in zip(TUNING, frets) if f is not None) == list(pitches)
    for invalid in [(39,), (85,), (40, 41), tuple(range(50, 57))]:
        assert fingering(invalid) is None


def test_all_available_strum_shapes():
    for root in range(12):
        for name, steps in SHAPES.items():
            pcs = {(root + step) % 12 for step in steps}
            for bass in pcs:
                shape = strum_shape(root, name, bass)
                if shape:
                    pitches = [b + f for b, f in zip(TUNING, shape) if f is not None]
                    assert min(pitches) % 12 == bass
                    assert {p % 12 for p in pitches} == pcs
                    assert None not in shape[6-len(pitches):]


def test_audio_harmony():
    data = check()
    assert sum(any(c["label"] == name and c["start"] <= .9+i*1.5 < c["end"]
                   for c in data["progression"])
               for i, (name, _) in enumerate(REFERENCE)) >= 4
    assert "C major" in data["key_candidates"]
