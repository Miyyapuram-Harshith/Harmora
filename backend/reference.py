"""Read an authorized MIDI reference separately from audio estimation."""
from collections import defaultdict, deque
from dataclasses import dataclass
from io import BytesIO
from math import isfinite

from mido import MidiFile, tick2second

from .practice import Practice, practice


@dataclass
class Event:
    start: float
    end: float
    midi: int


def read_reference(data: bytes) -> Practice:
    if not data.startswith(b"MThd") or len(data) < 14:
        raise ValueError("Invalid MIDI header")
    if not 1 <= int.from_bytes(data[10:12], "big") <= 64:
        raise ValueError("Unsupported track count")
    file = MidiFile(file=BytesIO(data))
    if file.type == 2 or file.ticks_per_beat <= 0:
        raise ValueError("Expected a shared beat clock")

    # Keep track identity for repeated notes on the same MIDI channel.
    timeline = []
    for track_id, track in enumerate(file.tracks):
        tick = 0
        for msg in track:
            tick += msg.time
            if tick > 2**31:
                raise ValueError("Invalid tick count")
            if msg.type == "set_tempo" or (msg.type in ("note_on", "note_off") and msg.channel != 9):
                timeline.append((tick, track_id, msg))

    tempo, previous, seconds = 500000, 0, 0.0
    held = defaultdict(deque)
    notes = []
    for tick, track_id, msg in sorted(timeline, key=lambda entry: entry[0]):
        seconds += tick2second(tick - previous, file.ticks_per_beat, tempo)
        previous = tick
        if not isfinite(seconds) or seconds > 600:
            raise ValueError("Reference too long")
        if msg.type == "set_tempo":
            if msg.tempo <= 0:
                raise ValueError("Invalid tempo")
            tempo = msg.tempo
            continue
        key = (track_id, msg.channel, msg.note)
        if msg.type == "note_on" and msg.velocity:
            held[key].append(seconds)
        elif held[key]:
            start = held[key].popleft()
            if seconds > start:
                notes.append(Event(start, seconds, msg.note))
                if len(notes) > 5000:
                    raise ValueError("Too many notes")
    if not notes or any(held.values()):
        raise ValueError("No complete pitched reference")
    return practice(notes)
