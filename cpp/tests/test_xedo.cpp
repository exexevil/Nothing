#include "xedo/dsp_engine.hpp"
#include "xedo/library_db.hpp"
#include "xedo/player_core.hpp"

#include <cassert>
#include <cmath>
#include <cstdio>
#include <iostream>
#include <vector>

int main() {
  using namespace xedo;

  const std::uint32_t sr = 48000;
  const auto ref = DspEngine::synthesize_reference_tone(sr, 0.5, 220.0);

  // Test 1: Pure Audio Mode bit-exact bypass
  {
    DspEngine dsp(sr);
    UserSettings s;
    s.pure_audio_mode = true;
    EqualizerPreset eq;
    eq.bands = {12, 12, -12, 0, 6, -6, 12, 0, -12, 12};
    eq.bass_boost_db = 12.0;
    eq.reverb_mix = 0.5;
    dsp.configure(s, eq);

    std::vector<float> out;
    const auto m = dsp.process_interleaved(ref, out);
    assert(out.size() == ref.size());
    assert(m.pure_audio_max_delta == 0.0);
    for (std::size_t i = 0; i < ref.size(); ++i) {
      assert(out[i] == ref[i]);
    }
  }

  // Test 2: Active EQ alters signal as expected
  {
    DspEngine dsp(sr);
    UserSettings s;
    s.pure_audio_mode = false;
    EqualizerPreset eq;
    eq.bands[1] = 10.0; // +10 dB @ 64 Hz
    eq.bass_boost_db = 6.0;
    eq.reverb_mix = 0.25;
    dsp.configure(s, eq);

    std::vector<float> out;
    const auto m = dsp.process_interleaved(ref, out);
    assert(m.pure_audio_max_delta > 0.01);
    assert(m.frames_processed == ref.size() / 2);
  }

  // Test 3: 16-bit WAV round-trip I/O
  {
    const std::string tmp_path = "/tmp/xedo_unit_test.wav";
    assert(DspEngine::write_wav_16bit(tmp_path, ref, sr));
    std::vector<float> read_back;
    std::uint32_t read_sr = 0;
    assert(DspEngine::read_wav_16bit(tmp_path, read_back, read_sr));
    assert(read_sr == sr);
    assert(read_back.size() == ref.size());
    std::remove(tmp_path.c_str());
  }

  // Test 4: Library duplicate rejection + Search
  {
    LibraryDatabase db;
    const auto tracks = db.list_tracks();
    assert(!tracks.empty());
    assert(!db.add_track(tracks.front()));
    const auto matches = db.search_tracks("Midnight");
    assert(!matches.empty());
  }

  // Test 5: PlayerCore themes + queue + sleep timer
  {
    PlayerCore core;
    assert(PlayerCore::all_themes().size() == 8);
    core.start_sleep_timer(60);
    assert(core.sleep_timer_active());
    assert(!core.tick_sleep_timer(30));
    assert(core.tick_sleep_timer(30));
    assert(!core.sleep_timer_active());
  }

  std::cout << "ALL XE DO C++20 TESTS PASSED\n";
  return 0;
}
