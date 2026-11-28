#include "xedo/player_core.hpp"

#include <random>

namespace xedo {

PlayerCore::PlayerCore() {
  dsp_.configure(settings_, active_preset_);
  const auto tracks = db_.list_tracks(settings_.default_sort, true);
  std::vector<std::string> ids;
  ids.reserve(tracks.size());
  for (const auto& t : tracks) {
    ids.push_back(t.id);
  }
  load_queue(ids, 0);
}

void PlayerCore::set_pure_audio_mode(bool enabled) {
  settings_.pure_audio_mode = enabled;
  if (enabled) {
    settings_.playback_speed = 1.0;
  }
  dsp_.configure(settings_, active_preset_);
}

void PlayerCore::set_eq_preset(const EqualizerPreset& preset) {
  active_preset_ = preset;
  settings_.active_eq_preset_id = preset.id;
  dsp_.configure(settings_, active_preset_);
}

void PlayerCore::set_repeat_mode(RepeatMode mode) {
  settings_.repeat_mode = mode;
}

void PlayerCore::set_shuffle(bool enabled) {
  settings_.shuffle = enabled;
}

void PlayerCore::set_theme(ThemeId theme) {
  settings_.active_theme = theme;
}

void PlayerCore::load_queue(const std::vector<std::string>& track_ids, std::size_t start_index) {
  queue_ = track_ids;
  if (queue_.empty()) {
    queue_index_ = 0;
    return;
  }
  queue_index_ = std::min(start_index, queue_.size() - 1);
  history_.push_back(queue_[queue_index_]);
}

std::optional<std::string> PlayerCore::current_track_id() const {
  if (queue_.empty() || queue_index_ >= queue_.size()) return std::nullopt;
  return queue_[queue_index_];
}

std::optional<std::string> PlayerCore::next_track(bool user_initiated) {
  if (queue_.empty()) return std::nullopt;

  if (!user_initiated && settings_.repeat_mode == RepeatMode::One) {
    return queue_[queue_index_];
  }

  if (settings_.shuffle && queue_.size() > 1) {
    static thread_local std::mt19937 rng{42};
    std::uniform_int_distribution<std::size_t> dist(0, queue_.size() - 1);
    std::size_t next = dist(rng);
    if (next == queue_index_) {
      next = (next + 1) % queue_.size();
    }
    queue_index_ = next;
    history_.push_back(queue_[queue_index_]);
    return queue_[queue_index_];
  }

  if (queue_index_ + 1 < queue_.size()) {
    ++queue_index_;
    history_.push_back(queue_[queue_index_]);
    return queue_[queue_index_];
  }

  if (settings_.repeat_mode == RepeatMode::All || user_initiated) {
    queue_index_ = 0;
    history_.push_back(queue_[queue_index_]);
    return queue_[queue_index_];
  }

  return std::nullopt;
}

std::optional<std::string> PlayerCore::previous_track() {
  if (queue_.empty()) return std::nullopt;
  if (queue_index_ > 0) {
    --queue_index_;
  } else if (settings_.repeat_mode == RepeatMode::All) {
    queue_index_ = queue_.size() - 1;
  }
  return queue_[queue_index_];
}

void PlayerCore::start_sleep_timer(std::uint32_t seconds) {
  sleep_timer_remaining_sec_ = seconds;
}

bool PlayerCore::tick_sleep_timer(std::uint32_t elapsed_seconds) {
  if (sleep_timer_remaining_sec_ == 0) return false;
  if (elapsed_seconds >= sleep_timer_remaining_sec_) {
    sleep_timer_remaining_sec_ = 0;
    return true; // Timer expired -> pause playback
  }
  sleep_timer_remaining_sec_ -= elapsed_seconds;
  return false;
}

const std::vector<ThemeDefinition>& PlayerCore::all_themes() {
  static const std::vector<ThemeDefinition> themes = {
      {ThemeId::LiquidGlass, "liquid-glass", "Liquid Glass", "Translucent Glassmorphism", "#1D4ED8", "#3B82F6", "#09090D", false},
      {ThemeId::MidnightPurple, "midnight-purple", "Midnight Purple", "Futuristic Electric Violet", "#A276FF", "#C084FC", "#09090D", false},
      {ThemeId::AmoledBlack, "amoled-black", "AMOLED Black", "Ultra-Minimal Luxury", "#FFFFFF", "#D4D4D8", "#000000", true},
      {ThemeId::OceanBlue, "ocean-blue", "Ocean Blue", "Calm Deep Navy", "#38BDF8", "#0284C7", "#06111E", false},
      {ThemeId::SunsetOrange, "sunset-orange", "Sunset Orange", "Warm Amber & Ember", "#FB923C", "#F59E0B", "#141013", false},
      {ThemeId::RoseGold, "rose-gold", "Rose Gold", "Burgundy & Champagne", "#F472B6", "#FBCFE8", "#160A11", false},
      {ThemeId::ForestGreen, "forest-green", "Forest Green", "Botanical Emerald Calm", "#34D399", "#10B981", "#07130E", false},
      {ThemeId::CyberNeon, "cyber-neon", "Cyber Neon", "Cyan & Magenta Grid", "#00F5D4", "#FF2E93", "#07070B", false},
  };
  return themes;
}

const ThemeDefinition& PlayerCore::current_theme() const {
  for (const auto& t : all_themes()) {
    if (t.id == settings_.active_theme) return t;
  }
  return all_themes().front();
}

} // namespace xedo
