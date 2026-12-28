# Research plan
Upstream review, December 2026. Licenses below refer to repositories. Check the exact artifact, training provenance, attribution, redistribution and commercial terms independently before product use. Only Basic Pitch inference has been exercised here.

| Candidate | Availability and next compatibility check |
|---|---|
| [Basic Pitch](https://github.com/spotify/basic-pitch) | Apache-2.0. Bundled ICASSP 2022 ONNX, instrument-independent polyphony, preferred for isolated sources. Verify bend limits on slides. |
| [Demucs](https://github.com/facebookresearch/demucs) | MIT, archived. PyTorch pretrained stems. Compare mix and separated input for leakage and lost attacks. |
| [BS-RoFormer](https://github.com/lucidrains/BS-RoFormer) | MIT PyTorch implementation links external weights. Select a cleared checkpoint and measure chunk memory before M4 trials. |
| [MT3](https://github.com/magenta/mt3) | Apache-2.0, Colab checkpoints. Isolate T5X/JAX stack and measure CPU viability. |
| [YourMT3+](https://github.com/mimbres/YourMT3) | GPL-3.0 project and demo. Confirm exact plus checkpoint and local runtime before testing instrument labels. |
| [CREPE](https://github.com/marl/crepe) | MIT, Keras monophonic pitch models. Isolate TensorFlow. Compare vibrato tracking on solo stems. |
| [librosa](https://github.com/librosa/librosa) | ISC, installed. pYIN is a non-neural monophonic F0 baseline. Evaluate voicing and multi-resolution onset, chroma and beat features. |
| [CompIAM](https://github.com/MTG/compIAM) | AGPL-3.0 with tool-specific exceptions. Review individual melody and rhythm assets before integration. |
| [Piano transcription](https://github.com/bytedance/piano_transcription) | Archived pretrained PyTorch project. License unresolved here. Test pedal and repeated key offsets only after clearance. |
| [Continuous guitar transcription](https://github.com/cwitkowitz/guitar-transcription-continuous) | MIT, model artifacts described upstream. Check checkpoint dependencies and string assignment on bends. |

Run heavy candidates sequentially in separate environments. Record peak memory, cold start and warm real-time factor on arm64 CPU before trying MPS. Never send clips to hosted demos. Compare tonic candidates from stable pitch classes and drone energy with expert Sa. Preserve ambiguity and evaluate octave separately. Test chord templates with bass and no-chord states. Evaluate tala against annotated cycle boundaries independently of BPM. Treat language and tradition as separate metadata.
