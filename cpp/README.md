# XE DO — C++20 Native Audio & Library Core

This directory contains the standalone **C++20** implementation of the XE DO core engine (`cpp/`).

## Modules
- `include/xedo/types.hpp`: Domain models (`Track`, `VideoItem`, `Playlist`, `EqualizerPreset`, `UserSettings`, `ThemeDefinition` for all 8 XE DO themes, `DspMetrics`).
- `include/xedo/dsp_engine.hpp` / `src/dsp_engine.cpp`:
  - Direct-Form II Transposed `BiquadFilter` 10-band Peaking EQ (`32 Hz` – `16 kHz`)
  - Low-Shelf Bass Boost (`85 Hz`) & High-Shelf Treble (`8.5 kHz`)
  - Mid/Side Stereo Width Matrix & Stereo `SchroederReverb`
  - **Pure Audio True-Bypass** (`pure_audio_mode = true` guarantees zero-DSP bit-exact passthrough)
  - 16-bin Hann-windowed DFT spectrum analyzer & 16-bit PCM RIFF WAV reader/writer
- `include/xedo/library_db.hpp` / `src/library_db.cpp`: Recursive `std::filesystem` media scanner, duplicate detection, track sorting, search, and playlist management.
- `include/xedo/player_core.hpp` / `src/player_core.cpp`: Queue, shuffle, repeat modes (`Off`/`All`/`One`), sleep timer, and 8-theme registry.
- `src/main.cpp`: CLI & JSON bridge (`--status`, `--test`, `--scan <dir>`, `--render-wav <out.wav>`).
- `tests/test_xedo.cpp`: Automated C++20 unit tests.

## Building & Running
### Using Make (Linux / macOS)
```bash
make -C cpp all test
./cpp/build/xedo --status
```

### Using CMake (Cross-Platform)
```bash
cmake -S cpp -B cpp/cmake-build -DCMAKE_BUILD_TYPE=Release
cmake --build cpp/cmake-build
ctest --test-dir cpp/cmake-build --output-on-failure
```
