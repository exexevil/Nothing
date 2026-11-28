#ifndef XEDO_PLAYER_CORE_HPP
#define XEDO_PLAYER_CORE_HPP

#include "xedo/dsp_engine.hpp"
#include "xedo/library_db.hpp"
#include "xedo/types.hpp"

#include <optional>
#include <string>
#include <vector>

namespace xedo {

class PlayerCore {
public:
  PlayerCore();

  LibraryDatabase& library() { return db_; }
  const LibraryDatabase& library() const { return db_; }

  DspEngine& dsp() { return dsp_; }
  const DspEngine& dsp() const { return dsp_; }

  const UserSettings& settings() const { return settings_; }
  const EqualizerPreset& active_preset() const { return active_preset_; }

  void set_pure_audio_mode(bool enabled);
  void set_eq_preset(const EqualizerPreset& preset);
  void set_repeat_mode(RepeatMode mode);
  void set_shuffle(bool enabled);
  void set_theme(ThemeId theme);

  void load_queue(const std::vector<std::string>& track_ids, std::size_t start_index = 0);
  std::optional<std::string> current_track_id() const;
  std::optional<std::string> next_track(bool user_initiated = true);
  std::optional<std::string> previous_track();

  void start_sleep_timer(std::uint32_t seconds);
  bool tick_sleep_timer(std::uint32_t elapsed_seconds);
  bool sleep_timer_active() const { return sleep_timer_remaining_sec_ > 0; }
  std::uint32_t sleep_timer_remaining() const { return sleep_timer_remaining_sec_; }

  static const std::vector<ThemeDefinition>& all_themes();
  const ThemeDefinition& current_theme() const;

private:
  LibraryDatabase db_;
  DspEngine dsp_;
  UserSettings settings_{};
  EqualizerPreset active_preset_{};
  std::vector<std::string> queue_;
  std::vector<std::string> history_;
  std::size_t queue_index_ = 0;
  std::uint32_t sleep_timer_remaining_sec_ = 0;
};

} // namespace xedo

#endif // XEDO_PLAYER_CORE_HPP
