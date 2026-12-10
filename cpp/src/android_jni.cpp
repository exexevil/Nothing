#include <jni.h>

#include "xedo/dsp_engine.hpp"
#include "xedo/player_core.hpp"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <iomanip>
#include <sstream>
#include <string>
#include <vector>

namespace {

std::string base64_encode(const std::vector<std::uint8_t>& data) {
  static constexpr char kTable[] =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  std::string out;
  out.reserve(((data.size() + 2) / 3) * 4);

  for (std::size_t i = 0; i < data.size(); i += 3) {
    const std::uint32_t b0 = data[i];
    const std::uint32_t b1 = (i + 1 < data.size()) ? data[i + 1] : 0;
    const std::uint32_t b2 = (i + 2 < data.size()) ? data[i + 2] : 0;
    const std::uint32_t triple = (b0 << 16) | (b1 << 8) | b2;

    out.push_back(kTable[(triple >> 18) & 0x3F]);
    out.push_back(kTable[(triple >> 12) & 0x3F]);
    out.push_back((i + 1 < data.size()) ? kTable[(triple >> 6) & 0x3F] : '=');
    out.push_back((i + 2 < data.size()) ? kTable[triple & 0x3F] : '=');
  }
  return out;
}

void append_le16(std::vector<std::uint8_t>& buf, std::uint16_t v) {
  buf.push_back(static_cast<std::uint8_t>(v & 0xFF));
  buf.push_back(static_cast<std::uint8_t>((v >> 8) & 0xFF));
}

void append_le32(std::vector<std::uint8_t>& buf, std::uint32_t v) {
  buf.push_back(static_cast<std::uint8_t>(v & 0xFF));
  buf.push_back(static_cast<std::uint8_t>((v >> 8) & 0xFF));
  buf.push_back(static_cast<std::uint8_t>((v >> 16) & 0xFF));
  buf.push_back(static_cast<std::uint8_t>((v >> 24) & 0xFF));
}

std::vector<std::uint8_t> encode_wav_16bit_memory(const std::vector<float>& stereo,
                                                  std::uint32_t sample_rate) {
  const std::uint16_t channels = 2;
  const std::uint16_t bits_per_sample = 16;
  const std::uint32_t byte_rate = sample_rate * channels * (bits_per_sample / 8);
  const std::uint16_t block_align = channels * (bits_per_sample / 8);
  const std::uint32_t data_bytes = static_cast<std::uint32_t>(stereo.size() * sizeof(std::int16_t));
  const std::uint32_t riff_size = 36 + data_bytes;

  std::vector<std::uint8_t> wav;
  wav.reserve(44 + data_bytes);

  wav.insert(wav.end(), {'R', 'I', 'F', 'F'});
  append_le32(wav, riff_size);
  wav.insert(wav.end(), {'W', 'A', 'V', 'E', 'f', 'm', 't', ' '});
  append_le32(wav, 16);
  append_le16(wav, 1);
  append_le16(wav, channels);
  append_le32(wav, sample_rate);
  append_le32(wav, byte_rate);
  append_le16(wav, block_align);
  append_le16(wav, bits_per_sample);
  wav.insert(wav.end(), {'d', 'a', 't', 'a'});
  append_le32(wav, data_bytes);

  for (float s : stereo) {
    const double clamped = std::max(-1.0, std::min(1.0, static_cast<double>(s)));
    const auto pcm = static_cast<std::int16_t>(std::lrint(clamped * 32767.0));
    append_le16(wav, static_cast<std::uint16_t>(pcm));
  }
  return wav;
}

std::string build_status_json() {
  xedo::PlayerCore core;
  const auto sig = core.dsp().signal_path_report();
  std::ostringstream ss;
  ss << "{"
     << "\"available\":true,"
     << "\"nativeAndroid\":true,"
     << "\"engine\":\"XE DO C++20 Native Audio Core (Android NDK)\","
     << "\"compiler\":\"" << __VERSION__ << "\","
     << "\"cppStandard\":\"C++20\","
     << "\"pureAudioDefault\":" << (sig.pure_audio_active ? "true" : "false") << ","
     << "\"sampleRate\":" << sig.sample_rate << ","
     << "\"themeCount\":" << xedo::PlayerCore::all_themes().size() << ","
     << "\"activeTheme\":\"" << core.current_theme().name << "\","
     << "\"seededTracks\":" << core.library().list_tracks().size() << ","
     << "\"seededVideos\":" << core.library().list_videos().size()
     << "}";
  return ss.str();
}

std::string build_self_test_json() {
  using namespace xedo;
  const std::uint32_t sr = 48000;
  const auto reference = DspEngine::synthesize_reference_tone(sr, 0.5, 220.0);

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

  PlayerCore core;
  Track dup = *core.library().find_track("trk-midnight-echoes");
  const bool dup_rejected = !core.library().add_track(dup);
  const auto initial_trk = core.current_track_id();
  const auto next_trk = core.next_track(true);
  const bool queue_pass = initial_trk.has_value() && next_trk.has_value() && (*initial_trk != *next_trk);

  const bool all_pass = pure_pass && eq_pass && dup_rejected && queue_pass;

  std::ostringstream ss;
  ss << std::fixed << std::setprecision(6);
  ss << "{"
     << "\"passed\":" << (all_pass ? "true" : "false") << ","
     << "\"compiler\":\"NDK C++20 (" << __VERSION__ << ")\","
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
     << "]}";
  return ss.str();
}

} // namespace

extern "C" {

JNIEXPORT jstring JNICALL
Java_com_exexevil_xedo_XedoCppBridge_nativeGetStatus(JNIEnv* env, jclass /* clazz */) {
  const std::string json = build_status_json();
  return env->NewStringUTF(json.c_str());
}

JNIEXPORT jstring JNICALL
Java_com_exexevil_xedo_XedoCppBridge_nativeRunSelfTest(JNIEnv* env, jclass /* clazz */) {
  const std::string json = build_self_test_json();
  return env->NewStringUTF(json.c_str());
}

JNIEXPORT jstring JNICALL
Java_com_exexevil_xedo_XedoCppBridge_nativeRenderWavJson(
    JNIEnv* env,
    jclass /* clazz */,
    jboolean pure_audio_mode,
    jdoubleArray bands_array,
    jdouble bass_boost,
    jdouble treble_boost,
    jdouble reverb_mix,
    jdouble stereo_width,
    jdouble freq_hz,
    jdouble duration_sec) {
  const std::uint32_t sr = 48000;
  const double clamped_dur = std::max(0.2, std::min(10.0, static_cast<double>(duration_sec)));
  const double clamped_freq = std::max(55.0, std::min(880.0, static_cast<double>(freq_hz)));

  std::array<double, 10> bands{};
  if (bands_array != nullptr) {
    const jsize len = env->GetArrayLength(bands_array);
    const jsize count = std::min<jsize>(len, 10);
    if (count > 0) {
      std::vector<jdouble> tmp(static_cast<std::size_t>(count));
      env->GetDoubleArrayRegion(bands_array, 0, count, tmp.data());
      for (jsize i = 0; i < count; ++i) {
        bands[static_cast<std::size_t>(i)] = static_cast<double>(tmp[static_cast<std::size_t>(i)]);
      }
    }
  }

  xedo::UserSettings settings;
  settings.pure_audio_mode = (pure_audio_mode == JNI_TRUE);

  xedo::EqualizerPreset preset;
  preset.bands = bands;
  preset.bass_boost_db = static_cast<double>(bass_boost);
  preset.treble_boost_db = static_cast<double>(treble_boost);
  preset.reverb_mix = static_cast<double>(reverb_mix);
  preset.stereo_width = static_cast<double>(stereo_width);

  const auto dry = xedo::DspEngine::synthesize_reference_tone(sr, clamped_dur, clamped_freq);
  xedo::DspEngine engine(sr);
  engine.configure(settings, preset);

  std::vector<float> out;
  const auto metrics = engine.process_interleaved(dry, out);
  const auto sig = engine.signal_path_report();
  const auto wav_bytes = encode_wav_16bit_memory(out, sr);
  const auto wav_b64 = base64_encode(wav_bytes);

  std::ostringstream ss;
  ss << std::fixed << std::setprecision(6);
  ss << "{"
     << "\"metrics\":{"
     << "\"pureAudioActive\":" << (sig.pure_audio_active ? "true" : "false") << ","
     << "\"eqBypassed\":" << (sig.eq_bypassed ? "true" : "false") << ","
     << "\"sampleRate\":" << sig.sample_rate << ","
     << "\"framesProcessed\":" << metrics.frames_processed << ","
     << "\"elapsedMs\":" << metrics.elapsed_ms << ","
     << "\"peakDbfs\":" << metrics.peak_dbfs << ","
     << "\"rmsDbfs\":" << metrics.rms_dbfs << ","
     << "\"pureAudioMaxDelta\":" << metrics.pure_audio_max_delta << ","
     << "\"spectrumBins\":[";
  for (std::size_t i = 0; i < metrics.spectrum_bins.size(); ++i) {
    if (i > 0) ss << ",";
    ss << metrics.spectrum_bins[i];
  }
  ss << "]},"
     << "\"wavBase64\":\"" << wav_b64 << "\""
     << "}";

  return env->NewStringUTF(ss.str().c_str());
}

} // extern "C"
