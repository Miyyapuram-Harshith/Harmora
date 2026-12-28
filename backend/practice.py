"""Conservative harmony estimates and separate instrument suggestions."""
from collections import defaultdict
from functools import lru_cache
from itertools import product

from pydantic import BaseModel

NAMES = "C C♯ D D♯ E F F♯ G G♯ A A♯ B".split()
TUNING = (40, 45, 50, 55, 59, 64)
SHAPES = {
    "": (0, 4, 7), "m": (0, 3, 7), "dim": (0, 3, 6),
    "7": (0, 4, 7, 10), "maj7": (0, 4, 7, 11),
    "m7": (0, 3, 7, 10), "ø7": (0, 3, 6, 10),
}
# Invert the template index once. Ambiguous sets must abstain.
TEMPLATES = defaultdict(list)
for root in range(12):
    for suffix, intervals in SHAPES.items():
        TEMPLATES[frozenset((root + i) % 12 for i in intervals)].append((root, suffix))


class Attack(BaseModel):
    start: float
    pitches: list[int]
    frets: list[int | None] | None


class Chord(BaseModel):
    start: float
    end: float
    label: str
    shape: list[int | None] | None
    root: int
    quality: str
    pitches: list[int]


class Practice(BaseModel):
    progression: list[Chord]
    attacks: list[Attack]
    key_candidates: list[str]


@lru_cache(maxsize=512)
def fingering(pitches: tuple[int, ...]) -> tuple[int | None, ...] | None:
    """Low to high, distinct strings, four fingers, <= 4 consecutive frets."""
    if not 1 <= len(pitches) <= 6:
        return None
    best = None
    best_cost = float("inf")
    frets = [None] * 6

    def visit(index, held):
        nonlocal best, best_cost
        if index == len(pitches):
            cost = sum(held) + 2 * max(held, default=0)
            if cost < best_cost:
                best, best_cost = tuple(frets), cost
            return
        for string, base in enumerate(TUNING):
            fret = pitches[index] - base
            if frets[string] is not None or not 0 <= fret <= 20:
                continue
            new = held + [fret] if fret else held
            if len(new) > 4 or (new and max(new) - min(new) > 3):
                continue
            frets[string] = fret
            visit(index + 1, new)
            frets[string] = None

    visit(0, [])
    return best


@lru_cache(maxsize=128)
def strum_shape(root, quality, bass):
    """Revoice onto contiguous strings while retaining the inversion."""
    pcs = {(root + step) % 12 for step in SHAPES[quality]}
    best, cost = None, float("inf")
    for first in range(7 - len(pcs)):
        choices = [[f for f in range(13) if (base + f) % 12 in pcs]
                   for base in TUNING[first:]]
        for frets in product(*choices):
            notes = [base + f for base, f in zip(TUNING[first:], frets)]
            if min(notes) % 12 != bass or {p % 12 for p in notes} != pcs:
                continue
            held = [f for f in frets if f]
            if len(held) > 4 or (held and max(held) - min(held) > 3):
                continue
            score = max(frets) + sum(frets) / 4 + 2 * first
            if score < cost:
                best, cost = [None] * first + list(frets), score
    return best


def harmony(notes):
    # Only name sustained, simultaneous sets. Preserve bass and actual octaves.
    changes = defaultdict(list)
    for n in notes:
        changes[n.start].append((n.midi, 1))
        changes[n.end].append((n.midi, -1))
    active = defaultdict(int)
    spans = []
    times = sorted(changes)
    for a, b in zip(times, times[1:]):
        for midi, delta in changes[a]:
            active[midi] += delta
            if not active[midi]:
                del active[midi]
        pitches = sorted(active)
        matches = TEMPLATES.get(frozenset(p % 12 for p in pitches), [])
        if len(matches) != 1:
            continue
        root, quality = matches[0]
        bass = pitches[0] % 12
        label = NAMES[root] + quality + ("/" + NAMES[bass] if bass != root else "")
        if spans and spans[-1].end == a and spans[-1].pitches == pitches:
            spans[-1].end = b
        else:
            spans.append(Chord(start=a, end=b, label=label, root=root,
                               shape=strum_shape(root, quality, bass),
                               quality=quality, pitches=pitches))
    return [s for s in spans if s.end - s.start >= .15]


def practice(notes) -> Practice:
    groups = []
    for note in sorted(notes, key=lambda n: n.start):
        if not groups or note.start - groups[-1][0] > .06:
            groups.append((note.start, []))
        groups[-1][1].append(note.midi)
    attacks = []
    for start, group in groups:
        pitches = sorted(group)
        attacks.append(Attack(start=start, pitches=pitches, frets=fingering(tuple(pitches))))
    chords = harmony(notes)
    pcs = {n.midi % 12 for n in notes}
    keys = []
    if len(pcs) >= 6:
        for i in range(12):
            if pcs <= {(i + step) % 12 for step in (0, 2, 4, 5, 7, 9, 11)}:
                keys.extend([NAMES[i] + " major", NAMES[(i + 9) % 12] + " minor"])
    return Practice(progression=chords, attacks=attacks, key_candidates=keys)
