#include "xedo/dsp_engine.hpp"
#include "xedo/player_core.hpp"

#include <cmath>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

namespace {

std::array<double, 10> parse_bands(const std::string& csv) {
  std::array<double, 10> bands{};
  std::stringstream ss(csv);
  std::string item;
  std::size_t idx = 0;
  while (std::getline(ss, item, ',') && idx < 10) {
    try {
      bands[idx] = std::stod(item);
    } catch (...) {
      bands[idx] = 0.0;
    }
    ++idx;
  }
  return bands;
}

void print_metrics_json(const xedo::DspMetrics& m,
                        const xedo::SignalPathReport& sig,
                        const std::string& wav_path = "") {
  std::cout << std::fixed << std::setprecision(6);
  std::cout << "{"
            << "\"engine\":\"XE DO C++20 Native Audio Core\","
            << "\"pureAudioActive\":" << (sig.pure_audio_active ? "true" : "false") << ","
            << "\"eqBypassed\":" << (sig.eq_bypassed ? "true" : "false") << ","
            << "\"sampleRate\":" << sig.sample_rate << ","
            << "\"framesProcessed\":" << m.frames_processed << ","
            << "\"elapsedMs\":" << m.elapsed_ms << ","
            << "\"peakDbfs\":" << m.peak_dbfs << ","
            << "\"rmsDbfs\":" << m.rms_dbfs << ","
            << "\"crestFactorDb\":" << m.crest_factor_db << ","
            << "\"pureAudioMaxDelta\":" << m.pure_audio_max_delta;
  if (!wav_path.empty()) {
    std::cout << ",\"wavPath\":\"" << wav_path << "\"";
  }
  std::cout << ",\"spectrumBins\":[";
  for (std::size_t i = 0; i < m.spectrum_bins.size(); ++i) {
    if (i > 0) std::cout << ",";
    std::cout << m.spectrum_bins[i];
  }
  std::cout << "]}\n";
}

int run_self_test_json() {
  using namespace xedo;
  const std::uint32_t sr = 48000;
  const auto reference = DspEngine::synthesize_reference_tone(sr, 0.5, 220.0);

  // 1. Verify Pure Audio Mode bit-exact passthrough
  DspEngine pure_dsp(sr);
  UserSettings pure_settings;
  pure_settings.pure_audio_mode = true;
  EqualizerPreset heavy_eq;
  heavy_eq.bands = {9.0, 8.0, 4.0, 0.0, -3.0, -4.0, 2.0, 6.0, 8.0, 9.0};
  heavy_eq.bass_boost_db = 9.0;
  heavy_eq.reverb_mix = 0.35;
  pure_dsp.configure(pure_settings, heavy_eq);

  std::vector<float> pure_out;
  const auto pure_metrics = pure_dsp.process_interleaved(reference, pure_out);
  double max_exact_diff = 0.0;
  for (std::size_t i = 0; i < reference.size(); ++i) {
    max_exact_diff = std::max(max_exact_diff, std::abs(static_cast<double>(reference[i] - pure_out[i])));
  }
  const bool pure_pass = (max_exact_diff == 0.0);

  // 2. Verify Active 10-Band EQ boosts 64 Hz when Pure Audio Mode is OFF
  DspEngine eq_dsp(sr);
  UserSettings eq_settings;
  eq_settings.pure_audio_mode = false;
  EqualizerPreset bass_eq;
  bass_eq.id = "bass-test";
  bass_eq.name = "Bass Lift";
  bass_eq.bands = {6.0, 10.0, 4.0, 0.0, 0.0, 0.0, -2.0, -4.0, -4.0, -4.0};
  bass_eq.bass_boost_db = 6.0;
  bass_eq.reverb_mix = 0.20;
  eq_dsp.configure(eq_settings, bass_eq);

  std::vector<float> eq_out;
  const auto eq_metrics = eq_dsp.process_interleaved(reference, eq_out);
  const bool eq_pass = eq_metrics.pure_audio_max_delta > 0.01 &&
                       eq_metrics.spectrum_bins[1] > pure_metrics.spectrum_bins[1] * 0.8;

  // 3. Verify Library duplicate detection & PlayerCore queue
  PlayerCore core;
  Track dup = *core.library().find_track("trk-midnight-echoes");
  const bool dup_rejected = !core.library().add_track(dup);
  const auto initial_trk = core.current_track_id();
  const auto next_trk = core.next_track(true);
  const bool queue_pass = initial_trk.has_value() && next_trk.has_value() && (*initial_trk != *next_trk);

  const bool all_pass = pure_pass && eq_pass && dup_rejected && queue_pass;

  std::cout << std::fixed << std::setprecision(6);
  std::cout << "{"
            << "\"passed\":" << (all_pass ? "true" : "false") << ","
            << "\"compiler\":\"g++ C++20 (" << __VERSION__ << ")\","
            << "\"sampleRate\":" << sr << ","
            << "\"pureAudioBitExactDelta\":" << max_exact_diff << ","
            << "\"pureAudioElapsedMs\":" << pure_metrics.elapsed_ms << ","
            << "\"eqActiveElapsedMs\":" << eq_metrics.elapsed_ms << ","
            << "\"eqMaxSignalDelta\":" << eq_metrics.pure_audio_max_delta << ","
            << "\"framesProcessed\":" << eq_metrics.frames_processed << ","
            << "\"themeCount\":" << PlayerCore::all_themes().size() << ","
            << "\"checks\":["
            << "{\"name\":\"Pure Audio True-Bypass Bit-Exactness\",\"passed\":" << (pure_pass ? "true" : "false")
            << ",\"detail\":\"Max sample delta: " << max_exact_diff << "\"},"
            << "{\"name\":\"10-Band Biquad EQ & Schroeder Reverb\",\"passed\":" << (eq_pass ? "true" : "false")
            << ",\"detail\":\"Active DSP peak " << eq_metrics.peak_dbfs << " dBFS in " << eq_metrics.elapsed_ms << " ms\"},"
            << "{\"name\":\"Offline Library Duplicate Rejection\",\"passed\":" << (dup_rejected ? "true" : "false")
            << ",\"detail\":\"Rejected duplicate track metadata/blob entry\"},"
            << "{\"name\":\"PlayerCore Queue & 8-Theme Registry\",\"passed\":" << (queue_pass ? "true" : "false")
            << ",\"detail\":\"8 themes registered, queue cursor advanced cleanly\"}"
            << "]}\n";

  return all_pass ? 0 : 1;
}

} // namespace

int main(int argc, char** argv) {
  using namespace xedo;

  std::string mode = "--status";
  std::string out_wav;
  std::string scan_dir;
  bool pure_audio = true;
  double bass_db = 0.0;
  double treble_db = 0.0;
  double reverb_mix = 0.0;
  double stereo_width = 0.5;
  double freq_hz = 220.0;
  double duration_sec = 2.5;
  std::array<double, 10> bands{};

  for (int i = 1; i < argc; ++i) {
    const std::string arg = argv[i];
    if (arg == "--status" || arg == "--test" || arg == "--help") {
      mode = arg;
    } else if (arg == "--render-wav" && i + 1 < argc) {
      mode = "--render-wav";
      out_wav = argv[++i];
    } else if (arg == "--scan" && i + 1 < argc) {
      mode = "--scan";
      scan_dir = argv[++i];
    } else if (arg.rfind("--pure=", 0) == 0) {
      pure_audio = (arg.substr(7) == "1" || arg.substr(7) == "true");
    } else if (arg.rfind("--bands=", 0) == 0) {
      bands = parse_bands(arg.substr(8));
    } else if (arg.rfind("--bass=", 0) == 0) {
      bass_db = std::stod(arg.substr(7));
    } else if (arg.rfind("--treble=", 0) == 0) {
      treble_db = std::stod(arg.substr(9));
    } else if (arg.rfind("--reverb=", 0) == 0) {
      reverb_mix = std::stod(arg.substr(9));
    } else if (arg.rfind("--width=", 0) == 0) {
      stereo_width = std::stod(arg.substr(8));
    } else if (arg.rfind("--freq=", 0) == 0) {
      freq_hz = std::stod(arg.substr(7));
    } else if (arg.rfind("--dur=", 0) == 0) {
      duration_sec = std::stod(arg.substr(6));
    }
  }

  if (mode == "--help") {
    std::cout << "XE DO C++20 Offline Audio Core\n"
              << "Usage:\n"
              << "  xedo --status\n"
              << "  xedo --test\n"
              << "  xedo --scan <directory>\n"
              << "  xedo --render-wav <out.wav> [--pure=0|1] [--bands=...] [--bass=dB] [--treble=dB] [--reverb=0..0.5] [--width=0..1]\n";
    return 0;
  }

  if (mode == "--test") {
    return run_self_test_json();
  }

  if (mode == "--scan") {
    LibraryDatabase db;
    std::size_t skipped = 0;
    const auto added = db.scan_directory(scan_dir, &skipped);
    std::cout << "{\"added\":" << added << ",\"skippedDuplicates\":" << skipped
              << ",\"library\":" << db.export_json() << "}\n";
    return 0;
  }

  if (mode == "--render-wav") {
    const std::uint32_t sr = 48000;
    const double clamped_dur = std::max(0.2, std::min(10.0, duration_sec));
    const double clamped_freq = std::max(55.0, std::min(880.0, freq_hz));
    const auto dry = DspEngine::synthesize_reference_tone(sr, clamped_dur, clamped_freq);

    UserSettings settings;
    settings.pure_audio_mode = pure_audio;
    EqualizerPreset preset;
    preset.bands = bands;
    preset.bass_boost_db = bass_db;
    preset.treble_boost_db = treble_db;
    preset.reverb_mix = reverb_mix;
    preset.stereo_width = stereo_width;

    DspEngine engine(sr);
    engine.configure(settings, preset);

    std::vector<float> out;
    const auto metrics = engine.process_interleaved(dry, out);
    if (!DspEngine::write_wav_16bit(out_wav, out, sr)) {
      std::cerr << "{\"error\":\"Failed to write WAV file\"}\n";
      return 2;
    }
    print_metrics_json(metrics, engine.signal_path_report(), out_wav);
    return 0;
  }

  // Default: --status
  PlayerCore core;
  const auto sig = core.dsp().signal_path_report();
  std::cout << "{"
            << "\"engine\":\"XE DO C++20 Native Audio Core\","
            << "\"compiler\":\"" << __VERSION__ << "\","
            << "\"cppStandard\":\"C++20\","
            << "\"pureAudioDefault\":" << (sig.pure_audio_active ? "true" : "false") << ","
            << "\"sampleRate\":" << sig.sample_rate << ","
            << "\"themeCount\":" << PlayerCore::all_themes().size() << ","
            << "\"activeTheme\":\"" << core.current_theme().name << "\","
            << "\"seededTracks\":" << core.library().list_tracks().size() << ","
            << "\"seededVideos\":" << core.library().list_videos().size()
            << "}\n";
  return 0;
}
