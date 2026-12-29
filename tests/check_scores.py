"""Run from repository root with Python, mido and Node 22.18+."""
import json
import subprocess
from io import BytesIO
from pathlib import Path

import mido

script = """
import {scores} from "./app/scores.ts";
import {arrange,exportMidi} from "./app/arrangement.ts";
import {transform} from "./app/harmony.ts";
console.log(JSON.stringify(scores.map(s=>{
  const data=arrange(s,transform);
  return [s,data,[...exportMidi(data,s.bpm,s.beats)]];
})));
"""
scores = json.loads(subprocess.check_output(
    ["node", "--experimental-strip-types", "--input-type=module", "-e", script],
    cwd=Path(__file__).resolve().parents[1] / "web",
))
counts = [0, 0]
for score, data, raw in scores:
    mid = mido.MidiFile(file=BytesIO(bytes(raw)))
    assert mid.type == 1 and mid.ticks_per_beat == 480 and len(mid.tracks) == 2
    bpm = score["bpm"]
    meter, = [m for m in mid.tracks[0] if m.type == "time_signature"]
    assert (meter.numerator, meter.denominator) == (score["beats"], 4)
    tempo, = [m.tempo for m in mid.tracks[0] if m.type == "set_tempo"]
    assert abs(tempo - 60000000 / bpm) <= 0.5
    for channel, part in enumerate(("lead", "backing")):
        tick = 0
        events = []
        for msg in mid.tracks[channel]:
            tick += msg.time
            if not msg.is_meta:
                assert msg.channel == channel
                events.append((tick, msg.note, msg.type))
        assert tick == len(data["bars"]) * score["beats"] * 480
        expected = [(round(note[field] * bpm * 8), note["midi"], kind)
                    for note in data[part]
                    for field, kind in (("start", "note_on"), ("end", "note_off"))]
        assert sorted(events) == sorted(expected), score["title"]
        counts[channel] += len(data[part])
print(len(scores), "scores verified. Melody and accompaniment note counts", counts)
