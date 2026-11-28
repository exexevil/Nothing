#ifndef XEDO_DSP_ENGINE_HPP
#define XEDO_DSP_ENGINE_HPP

#include "xedo/types.hpp"

#include <array>
#include <cstdint>
#include <string>
#include <vector>

namespace xedo {

class BiquadFilter {
public:
  void configure_peaking(double sample_rate, double freq_hz, double q, double gain_db);
  void configure_low_shelf(double sample_rate, double freq_hz, double gain_db);
  void configure_high_shelf(double sample_rate, double freq_hz, double gain_db);
  void reset();
  double process_sample(double x);

private:
  double b0_ = 1.0, b1_ = 0.0, b2_ = 0.0;
  double a1_ = 0.0, a2_ = 0.0;
  double z1_ = 0.0, z2_ = 0.0;
};

class SchroederReverb {
public:
  explicit SchroederReverb(double sample_rate = 48000.0);
  void set_sample_rate(double sample_rate);
  void reset();
  void process_stereo(double& left, double& right, double mix);

private:
  struct DelayLine {
    std::vector<double> buffer;
    std::size_t index = 0;
    double feedback = 0.7;
    double filter_store = 0.0;
    double damp = 0.25;
  };

  double sample_rate_ = 48000.0;
  std::array<DelayLine, 4> combs_l_;
  std::array<DelayLine, 4> combs_r_;
  std::array<DelayLine, 2> allpass_l_;
  std::array<DelayLine, 2> allpass_r_;

  static double process_comb(DelayLine& line, double input);
  static double process_allpass(DelayLine& line, double input);
};

class DspEngine {
public:
  explicit DspEngine(std::uint32_t sample_rate = 48000);

  void configure(const UserSettings& settings, const EqualizerPreset& preset);
  void set_sample_rate(std::uint32_t sample_rate);
  void reset();

  // Processes interleaved stereo PCM frames (num_frames * 2 samples).
  // When pure_audio_mode is true, copies input to output bit-for-bit (zero DSP).
  DspMetrics process_interleaved(const std::vector<float>& input_stereo,
                                 std::vector<float>& output_stereo) const;

  SignalPathReport signal_path_report() const;

  // Generates a studio harmonic stereo test signal (synthesized offline in C++).
  static std::vector<float> synthesize_reference_tone(std::uint32_t sample_rate,
                                                      double duration_sec,
                                                      double base_freq_hz = 220.0);

  // Computes 16-bin Hann-windowed DFT magnitude profile from mono/stereo frames.
  static std::array<double, 16> compute_spectrum_16(const std::vector<float>& stereo,
                                                    std::uint32_t sample_rate);

  // Writes and reads RIFF 16-bit PCM stereo WAV files.
  static bool write_wav_16bit(const std::string& path,
                              const std::vector<float>& stereo,
                              std::uint32_t sample_rate);
  static bool read_wav_16bit(const std::string& path,
                             std::vector<float>& out_stereo,
                             std::uint32_t& out_sample_rate);

private:
  std::uint32_t sample_rate_ = 48000;
  UserSettings settings_{};
  EqualizerPreset preset_{};
};

} // namespace xedo

#endif // XEDO_DSP_ENGINE_HPP
