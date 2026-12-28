from functools import cache
from hashlib import sha256
from pathlib import Path

import basic_pitch
import numpy as np
from basic_pitch.constants import AUDIO_N_SAMPLES, AUDIO_SAMPLE_RATE, ANNOT_N_FRAMES, FFT_HOP
from basic_pitch.inference import Model, get_audio_input
from basic_pitch.note_creation import output_to_notes_polyphonic, get_pitch_bends
from pydantic import BaseModel
from .practice import Practice

WEIGHTS = Path(basic_pitch.__file__).parent / "saved_models/icassp_2022/nmp.onnx"
DIGEST = "2c3c1d144bfa61ad236e92e169c13535c880469a12a047d4e73451f2c059a0ec"


class Note(BaseModel):
    start: float
    end: float
    midi: int
    activation: float
    bends: list[int]


class Transcription(BaseModel):
    model: str
    duration: float
    notes: list[Note]
    practice: Practice


class BasicPitch:
    name = "Basic Pitch 0.4.0 · ONNX"

    @cache
    def load(self) -> Model:
        if sha256(WEIGHTS.read_bytes()).hexdigest() != DIGEST:
            raise RuntimeError("Unexpected model checksum")
        return Model(WEIGHTS)

    def infer(self, wav: Path) -> list[Note]:
        # Match Basic Pitch's 30-frame overlap. Its rounded 86 fps trim
        # discards several seconds at ten minutes. Track sample positions instead.
        overlap = 30 * FFT_HOP
        hop = AUDIO_N_SAMPLES - overlap
        width = ANNOT_N_FRAMES - 30
        model = self.load()
        parts = {"note": [], "onset": [], "contour": []}
        for window, _, length in get_audio_input(wav, overlap, hop):
            for key, values in model.predict(window).items():
                parts[key].append(values[0, 15:-15].copy())

        def position(index):
            window, frame = divmod(index, width)
            return window * hop + frame * FFT_HOP

        indices = np.arange(len(parts["note"]) * width)
        count = int(np.searchsorted(position(indices), length))
        outputs = {k: np.concatenate(v)[:count] for k, v in parts.items()}
        events = output_to_notes_polyphonic(
            outputs["note"], outputs["onset"], onset_thresh=.5, frame_thresh=.3,
            infer_onsets=True, min_note_len=11, min_freq=None, max_freq=None,
            melodia_trick=True,
        )
        notes = [
            Note(start=position(a) / AUDIO_SAMPLE_RATE,
                 end=min(position(b), length) / AUDIO_SAMPLE_RATE,
                 midi=p, activation=v, bends=bends or [])
            for a, b, p, v, bends in get_pitch_bends(outputs["contour"], events)
        ]
        return sorted(notes, key=lambda n: (n.start, n.midi))
