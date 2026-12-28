from functools import cache
from hashlib import sha256
from pathlib import Path

import basic_pitch
from basic_pitch.inference import Model, predict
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
        _, _, events = predict(wav, self.load(), multiple_pitch_bends=True)
        return sorted(
            (Note(start=a, end=b, midi=p, activation=v, bends=bends or [])
             for a, b, p, v, bends in events),
            key=lambda n: (n.start, n.midi),
        )
