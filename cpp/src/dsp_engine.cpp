#include "xedo/dsp_engine.hpp"

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstring>
#include <fstream>
#include <numbers>

namespace xedo {

namespace {
constexpr double kPi = std::numbers::pi_v<double>;

double clamp_d(double v, double lo, double hi) {
  return std::max(lo, std::min(hi, v));
}

double soft_limit(double x) {
  if (std::abs(x) <= 0.92) return x;
  return std::tanh(x);
}
} // namespace

void BiquadFilter::configure_peaking(double sample_rate, double freq_hz, double q, double gain_db) {
  if (std::abs(gain_db) < 1e-4 || freq_hz >= sample_rate * 0.49) {
    b0_ = 1.0; b1_ = 0.0; b2_ = 0.0; a1_ = 0.0; a2_ = 0.0;
    return;
  }
  const double A = std::pow(10.0, gain_db / 40.0);
  const double w0 = 2.0 * kPi * freq_hz / sample_rate;
  const double cos_w0 = std::cos(w0);
  const double alpha = std::sin(w0) / (2.0 * std::max(0.2, q));

  const double b0 = 1.0 + alpha * A;
  const double b1 = -2.0 * cos_w0;
  const double b2 = 1.0 - alpha * A;
  const double a0 = 1.0 + alpha / A;
  const double a1 = -2.0 * cos_w0;
  const double a2 = 1.0 - alpha / A;

  b0_ = b0 / a0;
  b1_ = b1 / a0;
  b2_ = b2 / a0;
  a1_ = a1 / a0;
  a2_ = a2 / a0;
}

void BiquadFilter::configure_low_shelf(double sample_rate, double freq_hz, double gain_db) {
  if (std::abs(gain_db) < 1e-4) {
    b0_ = 1.0; b1_ = 0.0; b2_ = 0.0; a1_ = 0.0; a2_ = 0.0;
    return;
  }
  const double A = std::pow(10.0, gain_db / 40.0);
  const double w0 = 2.0 * kPi * freq_hz / sample_rate;
  const double cos_w0 = std::cos(w0);
  const double sin_w0 = std::sin(w0);
  const double alpha = (sin_w0 / 2.0) * std::sqrt(2.0);
  const double two_sqrt_a_alpha = 2.0 * std::sqrt(A) * alpha;

  const double b0 = A * ((A + 1.0) - (A - 1.0) * cos_w0 + two_sqrt_a_alpha);
  const double b1 = 2.0 * A * ((A - 1.0) - (A + 1.0) * cos_w0);
  const double b2 = A * ((A + 1.0) - (A - 1.0) * cos_w0 - two_sqrt_a_alpha);
  const double a0 = (A + 1.0) + (A - 1.0) * cos_w0 + two_sqrt_a_alpha;
  const double a1 = -2.0 * ((A - 1.0) + (A + 1.0) * cos_w0);
  const double a2 = (A + 1.0) + (A - 1.0) * cos_w0 - two_sqrt_a_alpha;

  b0_ = b0 / a0;
  b1_ = b1 / a0;
  b2_ = b2 / a0;
  a1_ = a1 / a0;
  a2_ = a2 / a0;
}

void BiquadFilter::configure_high_shelf(double sample_rate, double freq_hz, double gain_db) {
  if (std::abs(gain_db) < 1e-4 || freq_hz >= sample_rate * 0.49) {
    b0_ = 1.0; b1_ = 0.0; b2_ = 0.0; a1_ = 0.0; a2_ = 0.0;
    return;
  }
  const double A = std::pow(10.0, gain_db / 40.0);
  const double w0 = 2.0 * kPi * freq_hz / sample_rate;
  const double cos_w0 = std::cos(w0);
  const double sin_w0 = std::sin(w0);
  const double alpha = (sin_w0 / 2.0) * std::sqrt(2.0);
  const double two_sqrt_a_alpha = 2.0 * std::sqrt(A) * alpha;

  const double b0 = A * ((A + 1.0) + (A - 1.0) * cos_w0 + two_sqrt_a_alpha);
  const double b1 = -2.0 * A * ((A - 1.0) + (A + 1.0) * cos_w0);
  const double b2 = A * ((A + 1.0) + (A - 1.0) * cos_w0 - two_sqrt_a_alpha);
  const double a0 = (A + 1.0) - (A - 1.0) * cos_w0 + two_sqrt_a_alpha;
  const double a1 = 2.0 * ((A - 1.0) - (A + 1.0) * cos_w0);
  const double a2 = (A + 1.0) - (A - 1.0) * cos_w0 - two_sqrt_a_alpha;

  b0_ = b0 / a0;
  b1_ = b1 / a0;
  b2_ = b2 / a0;
  a1_ = a1 / a0;
  a2_ = a2 / a0;
}

void BiquadFilter::reset() {
  z1_ = 0.0;
  z2_ = 0.0;
}

double BiquadFilter::process_sample(double x) {
  const double y = b0_ * x + z1_;
  z1_ = b1_ * x - a1_ * y + z2_;
  z2_ = b2_ * x - a2_ * y;
  return y;
}

SchroederReverb::SchroederReverb(double sample_rate) {
  set_sample_rate(sample_rate);
}

void SchroederReverb::set_sample_rate(double sample_rate) {
  sample_rate_ = std::max(8000.0, sample_rate);
  const double scale = sample_rate_ / 44100.0;
  const std::array<int, 4> comb_tunings = {1116, 1188, 1277, 1356};
  const std::array<int, 2> allpass_tunings = {556, 441};
  const int stereo_spread = 23;

  for (std::size_t i = 0; i < 4; ++i) {
    const std::size_t len_l = static_cast<std::size_t>(std::max(16.0, comb_tunings[i] * scale));
    const std::size_t len_r = static_cast<std::size_t>(std::max(16.0, (comb_tunings[i] + stereo_spread) * scale));
    combs_l_[i].buffer.assign(len_l, 0.0);
    combs_r_[i].buffer.assign(len_r, 0.0);
    combs_l_[i].feedback = 0.78;
    combs_r_[i].feedback = 0.78;
    combs_l_[i].index = 0;
    combs_r_[i].index = 0;
    combs_l_[i].filter_store = 0.0;
    combs_r_[i].filter_store = 0.0;
  }

  for (std::size_t i = 0; i < 2; ++i) {
    const std::size_t len_l = static_cast<std::size_t>(std::max(16.0, allpass_tunings[i] * scale));
    const std::size_t len_r = static_cast<std::size_t>(std::max(16.0, (allpass_tunings[i] + stereo_spread) * scale));
    allpass_l_[i].buffer.assign(len_l, 0.0);
    allpass_r_[i].buffer.assign(len_r, 0.0);
    allpass_l_[i].feedback = 0.5;
    allpass_r_[i].feedback = 0.5;
    allpass_l_[i].index = 0;
    allpass_r_[i].index = 0;
  }
}

void SchroederReverb::reset() {
  for (auto& c : combs_l_) { std::fill(c.buffer.begin(), c.buffer.end(), 0.0); c.index = 0; c.filter_store = 0.0; }
  for (auto& c : combs_r_) { std::fill(c.buffer.begin(), c.buffer.end(), 0.0); c.index = 0; c.filter_store = 0.0; }
  for (auto& a : allpass_l_) { std::fill(a.buffer.begin(), a.buffer.end(), 0.0); a.index = 0; }
  for (auto& a : allpass_r_) { std::fill(a.buffer.begin(), a.buffer.end(), 0.0); a.index = 0; }
}

double SchroederReverb::process_comb(DelayLine& line, double input) {
  const double output = line.buffer[line.index];
  line.filter_store = output * (1.0 - line.damp) + line.filter_store * line.damp;
  line.buffer[line.index] = input + line.filter_store * line.feedback;
  line.index = (line.index + 1) % line.buffer.size();
  return output;
}

double SchroederReverb::process_allpass(DelayLine& line, double input) {
  const double bufout = line.buffer[line.index];
  const double output = -input + bufout;
  line.buffer[line.index] = input + bufout * line.feedback;
  line.index = (line.index + 1) % line.buffer.size();
  return output;
}

void SchroederReverb::process_stereo(double& left, double& right, double mix) {
  if (mix <= 1e-4) return;
  const double input = (left + right) * 0.015;
  double out_l = 0.0;
  double out_r = 0.0;

  for (std::size_t i = 0; i < 4; ++i) {
    out_l += process_comb(combs_l_[i], input);
    out_r += process_comb(combs_r_[i], input);
  }
  for (std::size_t i = 0; i < 2; ++i) {
    out_l = process_allpass(allpass_l_[i], out_l);
    out_r = process_allpass(allpass_r_[i], out_r);
  }

  const double dry = 1.0 - mix * 0.35;
  const double wet = mix * 2.2;
  left = left * dry + out_l * wet;
  right = right * dry + out_r * wet;
}

DspEngine::DspEngine(std::uint32_t sample_rate) : sample_rate_(sample_rate) {}

void DspEngine::configure(const UserSettings& settings, const EqualizerPreset& preset) {
  settings_ = settings;
  preset_ = preset;
}

void DspEngine::set_sample_rate(std::uint32_t sample_rate) {
  sample_rate_ = std::max<std::uint32_t>(8000, sample_rate);
}

void DspEngine::reset() {}

DspMetrics DspEngine::process_interleaved(const std::vector<float>& input_stereo,
                                          std::vector<float>& output_stereo) const {
  const auto t0 = std::chrono::steady_clock::now();
  const std::size_t total_samples = input_stereo.size();
  const std::size_t num_frames = total_samples / 2;
  output_stereo.resize(total_samples);

  DspMetrics metrics{};
  metrics.frames_processed = num_frames;

  if (num_frames == 0) {
    return metrics;
  }

  if (settings_.pure_audio_mode) {
    // True-bypass: direct bit-exact PCM copy with zero DSP alteration
    double sum_sq = 0.0;
    double peak = 0.0;
    for (std::size_t i = 0; i < total_samples; ++i) {
      const float s = input_stereo[i];
      output_stereo[i] = s;
      const double d = static_cast<double>(s);
      sum_sq += d * d;
      peak = std::max(peak, std::abs(d));
    }
    const auto t1 = std::chrono::steady_clock::now();
    metrics.elapsed_ms = std::chrono::duration<double, std::milli>(t1 - t0).count();
    metrics.peak_linear = peak;
    metrics.rms_linear = std::sqrt(sum_sq / static_cast<double>(total_samples));
    metrics.peak_dbfs = peak > 1e-9 ? 20.0 * std::log10(peak) : -120.0;
    metrics.rms_dbfs = metrics.rms_linear > 1e-9 ? 20.0 * std::log10(metrics.rms_linear) : -120.0;
    metrics.crest_factor_db = metrics.peak_dbfs - metrics.rms_dbfs;
    metrics.pure_audio_max_delta = 0.0;
    metrics.spectrum_bins = compute_spectrum_16(output_stereo, sample_rate_);
    return metrics;
  }

  // Active DSP pipeline: 10-band peaking EQ -> Bass low-shelf -> Treble high-shelf -> Stereo width -> Schroeder Reverb -> Soft Limiter
  std::array<BiquadFilter, 10> eq_l{};
  std::array<BiquadFilter, 10> eq_r{};
  for (std::size_t b = 0; b < 10; ++b) {
    const double g = clamp_d(preset_.bands[b], -12.0, 12.0);
    eq_l[b].configure_peaking(sample_rate_, kEqFrequencies[b], 1.15, g);
    eq_r[b].configure_peaking(sample_rate_, kEqFrequencies[b], 1.15, g);
  }

  BiquadFilter bass_l, bass_r, treble_l, treble_r;
  const double bass_db = clamp_d(preset_.bass_boost_db, 0.0, 12.0);
  const double treble_db = clamp_d(preset_.treble_boost_db, -6.0, 12.0);
  bass_l.configure_low_shelf(sample_rate_, 85.0, bass_db);
  bass_r.configure_low_shelf(sample_rate_, 85.0, bass_db);
  treble_l.configure_high_shelf(sample_rate_, 8500.0, treble_db);
  treble_r.configure_high_shelf(sample_rate_, 8500.0, treble_db);

  SchroederReverb reverb(static_cast<double>(sample_rate_));
  const double reverb_mix = clamp_d(preset_.reverb_mix, 0.0, 0.5);
  const double width_coeff = clamp_d(preset_.stereo_width, 0.0, 1.0) * 2.0; // 0.5 -> 1.0x natural width

  double sum_sq = 0.0;
  double peak = 0.0;
  double max_delta = 0.0;

  for (std::size_t frame = 0; frame < num_frames; ++frame) {
    double l = static_cast<double>(input_stereo[frame * 2]);
    double r = static_cast<double>(input_stereo[frame * 2 + 1]);
    const double in_l = l;
    const double in_r = r;

    for (std::size_t b = 0; b < 10; ++b) {
      l = eq_l[b].process_sample(l);
      r = eq_r[b].process_sample(r);
    }

    l = bass_l.process_sample(l);
    r = bass_r.process_sample(r);
    l = treble_l.process_sample(l);
    r = treble_r.process_sample(r);

    // Mid/Side Stereo Width
    const double mid = 0.5 * (l + r);
    const double side = 0.5 * (l - r) * width_coeff;
    l = mid + side;
    r = mid - side;

    if (reverb_mix > 1e-4) {
      reverb.process_stereo(l, r, reverb_mix);
    }

    l = soft_limit(l);
    r = soft_limit(r);

    output_stereo[frame * 2] = static_cast<float>(l);
    output_stereo[frame * 2 + 1] = static_cast<float>(r);

    max_delta = std::max(max_delta, std::max(std::abs(l - in_l), std::abs(r - in_r)));
    sum_sq += l * l + r * r;
    peak = std::max(peak, std::max(std::abs(l), std::abs(r)));
  }

  const auto t1 = std::chrono::steady_clock::now();
  metrics.elapsed_ms = std::chrono::duration<double, std::milli>(t1 - t0).count();
  metrics.peak_linear = peak;
  metrics.rms_linear = std::sqrt(sum_sq / static_cast<double>(total_samples));
  metrics.peak_dbfs = peak > 1e-9 ? 20.0 * std::log10(peak) : -120.0;
  metrics.rms_dbfs = metrics.rms_linear > 1e-9 ? 20.0 * std::log10(metrics.rms_linear) : -120.0;
  metrics.crest_factor_db = metrics.peak_dbfs - metrics.rms_dbfs;
  metrics.pure_audio_max_delta = max_delta;
  metrics.spectrum_bins = compute_spectrum_16(output_stereo, sample_rate_);
  return metrics;
}

SignalPathReport DspEngine::signal_path_report() const {
  SignalPathReport report;
  report.pure_audio_active = settings_.pure_audio_mode;
  report.sample_rate = sample_rate_;

  if (settings_.pure_audio_mode) {
    report.eq_bypassed = true;
    report.bass_treble_bypassed = true;
    report.reverb_bypassed = true;
    report.spatial_bypassed = true;
    report.playback_speed_locked = true;
    report.active_nodes = {
        "Local Media Decoder",
        "C++20 True-Bypass Unity Path (0 DSP Nodes)",
        "Device Audio Output",
    };
  } else {
    report.eq_bypassed = false;
    report.bass_treble_bypassed = false;
    report.reverb_bypassed = preset_.reverb_mix <= 0.001;
    report.spatial_bypassed = std::abs(preset_.stereo_width - 0.5) < 0.01;
    report.playback_speed_locked = std::abs(settings_.playback_speed - 1.0) < 0.01;
    report.active_nodes = {
        "Local Media Decoder",
        "10-Band C++20 Biquad Peaking EQ",
        "Bass Low-Shelf (85 Hz) & Treble High-Shelf (8.5 kHz)",
        "Mid/Side Stereo Width Matrix",
        "Schroeder Stereo Reverb",
        "Soft Limiter & Output Stage",
    };
  }
  return report;
}

std::vector<float> DspEngine::synthesize_reference_tone(std::uint32_t sample_rate,
                                                      double duration_sec,
                                                      double base_freq_hz) {
  const std::size_t frames = static_cast<std::size_t>(std::max(0.1, duration_sec) * sample_rate);
  std::vector<float> stereo(frames * 2, 0.0f);

  // Warm multi-harmonic studio chord + rhythmic pulse covering sub-bass through upper harmonics
  const std::array<double, 5> ratios = {0.25, 0.5, 1.0, 1.5, 4.0};
  const std::array<double, 5> amps = {0.22, 0.28, 0.25, 0.14, 0.08};

  for (std::size_t i = 0; i < frames; ++i) {
    const double t = static_cast<double>(i) / static_cast<double>(sample_rate);
    const double env_in = std::min(1.0, t / 0.04);
    const double env_out = std::min(1.0, (duration_sec - t) / 0.06);
    const double env = env_in * env_out;
    const double pulse = 0.72 + 0.28 * std::sin(2.0 * kPi * 2.0 * t);

    double l = 0.0;
    double r = 0.0;
    for (std::size_t h = 0; h < ratios.size(); ++h) {
      const double f = base_freq_hz * ratios[h];
      const double pan_l = 0.85 + 0.15 * std::sin(t * 0.9 + static_cast<double>(h));
      const double pan_r = 0.85 + 0.15 * std::cos(t * 0.9 + static_cast<double>(h));
      const double wave = std::sin(2.0 * kPi * f * t);
      l += amps[h] * wave * pan_l;
      r += amps[h] * wave * pan_r;
    }

    stereo[i * 2] = static_cast<float>(l * env * pulse * 0.65);
    stereo[i * 2 + 1] = static_cast<float>(r * env * pulse * 0.65);
  }
  return stereo;
}

std::array<double, 16> DspEngine::compute_spectrum_16(const std::vector<float>& stereo,
                                                      std::uint32_t sample_rate) {
  std::array<double, 16> bins{};
  const std::size_t num_frames = stereo.size() / 2;
  if (num_frames < 128) return bins;

  const std::size_t window_size = std::min<std::size_t>(2048, num_frames);
  const std::size_t offset = (num_frames - window_size) / 2;

  std::vector<double> windowed(window_size, 0.0);
  for (std::size_t n = 0; n < window_size; ++n) {
    const std::size_t idx = (offset + n) * 2;
    const double mono = 0.5 * (stereo[idx] + stereo[idx + 1]);
    const double hann = 0.5 * (1.0 - std::cos(2.0 * kPi * static_cast<double>(n) / static_cast<double>(window_size - 1)));
    windowed[n] = mono * hann;
  }

  // Evaluate 16 perceptually spaced target frequencies from 32 Hz to 14 kHz via Goertzel/DFT
  const std::array<double, 16> target_freqs = {
      32.0, 55.0, 90.0, 140.0, 220.0, 350.0, 550.0, 880.0,
      1320.0, 2000.0, 3000.0, 4400.0, 6200.0, 8800.0, 11500.0, 14500.0};

  double max_mag = 1e-9;
  for (std::size_t b = 0; b < 16; ++b) {
    const double f = target_freqs[b];
    if (f >= sample_rate * 0.48) {
      bins[b] = 0.0;
      continue;
    }
    const double w = 2.0 * kPi * f / static_cast<double>(sample_rate);
    const double coeff = 2.0 * std::cos(w);
    double q1 = 0.0, q2 = 0.0;
    for (std::size_t n = 0; n < window_size; ++n) {
      const double q0 = coeff * q1 - q2 + windowed[n];
      q2 = q1;
      q1 = q0;
    }
    const double mag2 = q1 * q1 + q2 * q2 - q1 * q2 * coeff;
    const double mag = std::sqrt(std::max(0.0, mag2)) / static_cast<double>(window_size);
    bins[b] = mag;
    max_mag = std::max(max_mag, mag);
  }

  for (double& v : bins) {
    v = clamp_d(v / max_mag, 0.0, 1.0);
  }
  return bins;
}

bool DspEngine::write_wav_16bit(const std::string& path,
                                const std::vector<float>& stereo,
                                std::uint32_t sample_rate) {
  std::ofstream out(path, std::ios::binary);
  if (!out.is_open()) return false;

  const std::uint16_t channels = 2;
  const std::uint16_t bits_per_sample = 16;
  const std::uint32_t byte_rate = sample_rate * channels * (bits_per_sample / 8);
  const std::uint16_t block_align = channels * (bits_per_sample / 8);
  const std::uint32_t data_bytes = static_cast<std::uint32_t>(stereo.size() * sizeof(std::int16_t));
  const std::uint32_t riff_size = 36 + data_bytes;

  auto write_u32 = [&](std::uint32_t v) {
    out.write(reinterpret_cast<const char*>(&v), sizeof(v));
  };
  auto write_u16 = [&](std::uint16_t v) {
    out.write(reinterpret_cast<const char*>(&v), sizeof(v));
  };

  out.write("RIFF", 4);
  write_u32(riff_size);
  out.write("WAVE", 4);
  out.write("fmt ", 4);
  write_u32(16);
  write_u16(1); // PCM
  write_u16(channels);
  write_u32(sample_rate);
  write_u32(byte_rate);
  write_u16(block_align);
  write_u16(bits_per_sample);
  out.write("data", 4);
  write_u32(data_bytes);

  for (float s : stereo) {
    const double clamped = clamp_d(static_cast<double>(s), -1.0, 1.0);
    const auto pcm = static_cast<std::int16_t>(std::lrint(clamped * 32767.0));
    out.write(reinterpret_cast<const char*>(&pcm), sizeof(pcm));
  }
  return out.good();
}

bool DspEngine::read_wav_16bit(const std::string& path,
                               std::vector<float>& out_stereo,
                               std::uint32_t& out_sample_rate) {
  std::ifstream in(path, std::ios::binary);
  if (!in.is_open()) return false;

  char header[44]{};
  in.read(header, 44);
  if (in.gcount() != 44) return false;
  if (std::string(header, 4) != "RIFF" || std::string(header + 8, 4) != "WAVE") {
    return false;
  }

  std::uint16_t channels = 0;
  std::uint32_t sample_rate = 0;
  std::uint16_t bits = 0;
  std::uint32_t data_bytes = 0;
  std::memcpy(&channels, header + 22, sizeof(channels));
  std::memcpy(&sample_rate, header + 24, sizeof(sample_rate));
  std::memcpy(&bits, header + 34, sizeof(bits));
  std::memcpy(&data_bytes, header + 40, sizeof(data_bytes));

  if (channels != 2 || bits != 16) return false;
  out_sample_rate = sample_rate;
  const std::size_t sample_count = data_bytes / sizeof(std::int16_t);
  std::vector<std::int16_t> raw(sample_count);
  in.read(reinterpret_cast<char*>(raw.data()), static_cast<std::streamsize>(data_bytes));
  if (!in) return false;

  out_stereo.resize(sample_count);
  for (std::size_t i = 0; i < sample_count; ++i) {
    out_stereo[i] = static_cast<float>(raw[i]) / 32767.0f;
  }
  return true;
}

} // namespace xedo
