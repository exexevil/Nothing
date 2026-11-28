#ifndef XEDO_TYPES_HPP
#define XEDO_TYPES_HPP

#include <array>
#include <cstdint>
#include <string>
#include <vector>

namespace xedo {

enum class RepeatMode { Off, All, One };

enum class SortField { Title, Artist, Album, Duration };

enum class ThemeId {
  LiquidGlass,
  MidnightPurple,
  AmoledBlack,
  OceanBlue,
  SunsetOrange,
  RoseGold,
  ForestGreen,
  CyberNeon
};

struct ThemeDefinition {
  ThemeId id;
  std::string slug;
  std::string name;
  std::string subtitle;
  std::string primary_accent;
  std::string secondary_accent;
  std::string dark_bg;
  bool is_amoled;
};

struct Track {
  std::string id;
  std::string title;
  std::string artist;
  std::string album;
  std::string genre;
  std::string folder;
  std::string format;
  std::string file_path;
  std::string file_name;
  std::uint64_t file_size = 0;
  double duration_sec = 0.0;
  std::uint32_t sample_rate = 48000;
  std::uint32_t bitrate_kbps = 1411;
  bool is_favorite = false;
  std::uint32_t play_count = 0;
  std::uint64_t date_added_ms = 0;
};

struct VideoItem {
  std::string id;
  std::string title;
  std::string folder;
  std::string format;
  std::string resolution;
  std::string file_path;
  std::string file_name;
  std::uint64_t file_size = 0;
  double duration_sec = 0.0;
  double last_position_sec = 0.0;
};

struct Playlist {
  std::string id;
  std::string name;
  std::string description;
  std::vector<std::string> track_ids;
  std::uint64_t created_at_ms = 0;
  std::uint64_t updated_at_ms = 0;
};

inline constexpr std::array<double, 10> kEqFrequencies = {
    32.0, 64.0, 125.0, 250.0, 500.0, 1000.0, 2000.0, 4000.0, 8000.0, 16000.0};

struct EqualizerPreset {
  std::string id = "flat";
  std::string name = "Flat";
  bool is_built_in = true;
  std::array<double, 10> bands{0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0};
  double bass_boost_db = 0.0;
  double treble_boost_db = 0.0;
  double reverb_mix = 0.0;
  double stereo_width = 0.5;
};

struct UserSettings {
  bool pure_audio_mode = true; // Pure Audio Mode ON by default
  bool autoplay = true;
  bool shuffle = false;
  RepeatMode repeat_mode = RepeatMode::Off;
  double playback_speed = 1.0;
  double volume = 0.85;
  ThemeId active_theme = ThemeId::LiquidGlass;
  SortField default_sort = SortField::Title;
  std::string active_eq_preset_id = "flat";
};

struct SignalPathReport {
  bool pure_audio_active = true;
  bool eq_bypassed = true;
  bool bass_treble_bypassed = true;
  bool reverb_bypassed = true;
  bool spatial_bypassed = true;
  bool playback_speed_locked = true;
  std::uint32_t sample_rate = 48000;
  std::vector<std::string> active_nodes;
};

struct DspMetrics {
  double peak_linear = 0.0;
  double rms_linear = 0.0;
  double peak_dbfs = -120.0;
  double rms_dbfs = -120.0;
  double crest_factor_db = 0.0;
  double pure_audio_max_delta = 0.0;
  double elapsed_ms = 0.0;
  std::uint64_t frames_processed = 0;
  std::array<double, 16> spectrum_bins{};
};

} // namespace xedo

#endif // XEDO_TYPES_HPP
