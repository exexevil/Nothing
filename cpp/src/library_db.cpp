#include "xedo/library_db.hpp"

#include <algorithm>
#include <cctype>
#include <cmath>
#include <filesystem>
#include <sstream>

namespace fs = std::filesystem;

namespace xedo {

namespace {
std::string to_lower(std::string s) {
  std::transform(s.begin(), s.end(), s.begin(),
                 [](unsigned char c) { return static_cast<char>(std::tolower(c)); });
  return s;
}

bool is_audio_ext(const std::string& ext) {
  static const std::vector<std::string> exts = {
      ".mp3", ".wav", ".flac", ".aac", ".m4a", ".ogg", ".opus"};
  const auto low = to_lower(ext);
  return std::find(exts.begin(), exts.end(), low) != exts.end();
}

bool is_video_ext(const std::string& ext) {
  static const std::vector<std::string> exts = {
      ".mp4", ".mkv", ".mov", ".avi", ".webm"};
  const auto low = to_lower(ext);
  return std::find(exts.begin(), exts.end(), low) != exts.end();
}

std::string json_escape(const std::string& s) {
  std::string out;
  out.reserve(s.size() + 8);
  for (char c : s) {
    if (c == '"') out += "\\\"";
    else if (c == '\\') out += "\\\\";
    else if (c == '\n') out += "\\n";
    else out += c;
  }
  return out;
}
} // namespace

LibraryDatabase::LibraryDatabase() {
  seed_defaults();
}

void LibraryDatabase::seed_defaults() {
  tracks_ = {
      {"trk-midnight-echoes", "Midnight Echoes (Pure Master)", "Kaelen Vance", "Nocturne Sessions",
       "Ambient Electronic", "/Music/Studio Masters", "FLAC", "", "midnight_echoes.flac", 32400000,
       248.0, 96000, 2304, true, 14, 1700000001000ULL},
      {"trk-velvet-horizon", "Velvet Horizon", "Maren Solberg", "Nordic Daylight",
       "Acoustic Indie", "/Music/Nordic Acoustic", "WAV", "", "velvet_horizon.wav", 41200000,
       214.0, 48000, 1536, true, 9, 1700000002000ULL},
      {"trk-obsidian-pulse", "Obsidian Pulse", "Nyx & Signal", "Subharmonic Vol. 2",
       "Deep Synthwave", "/Music/Electronic", "FLAC", "", "obsidian_pulse.flac", 28900000,
       262.0, 48000, 1411, false, 7, 1700000003000ULL},
      {"trk-cobalt-drift", "Cobalt Drift", "Sora Takahashi", "Kyoto Rain",
       "Neo-Classical", "/Music/Studio Masters", "AAC", "", "cobalt_drift.m4a", 9400000,
       195.0, 44100, 320, false, 5, 1700000004000ULL},
  };

  videos_ = {
      {"vid-nocturne-live", "Nocturne Sessions — Live Studio Take", "/Videos/Studio",
       "MP4", "1920x1080", "", "nocturne_live.mp4", 184000000, 312.0, 0.0},
  };

  playlists_ = {
      {"pl-pure-masters", "Pure Studio Masters", "Uncolored lossless reference tracks",
       {"trk-midnight-echoes", "trk-velvet-horizon"}, 1700000001000ULL, 1700000001000ULL},
  };
}

bool LibraryDatabase::is_duplicate_track(const Track& candidate) const {
  for (const auto& existing : tracks_) {
    if (!candidate.file_name.empty() && existing.file_name == candidate.file_name &&
        existing.file_size == candidate.file_size && candidate.file_size > 0) {
      return true;
    }
    if (to_lower(existing.title) == to_lower(candidate.title) &&
        to_lower(existing.artist) == to_lower(candidate.artist) &&
        std::abs(existing.duration_sec - candidate.duration_sec) < 0.5) {
      return true;
    }
  }
  return false;
}

bool LibraryDatabase::is_duplicate_video(const VideoItem& candidate) const {
  for (const auto& existing : videos_) {
    if (!candidate.file_name.empty() && existing.file_name == candidate.file_name &&
        existing.file_size == candidate.file_size && candidate.file_size > 0) {
      return true;
    }
  }
  return false;
}

bool LibraryDatabase::add_track(const Track& track) {
  if (is_duplicate_track(track)) return false;
  tracks_.push_back(track);
  return true;
}

bool LibraryDatabase::add_video(const VideoItem& video) {
  if (is_duplicate_video(video)) return false;
  videos_.push_back(video);
  return true;
}

std::size_t LibraryDatabase::scan_directory(const std::string& directory_path,
                                            std::size_t* skipped_duplicates) {
  std::size_t added = 0;
  std::size_t skipped = 0;
  std::error_code ec;
  if (!fs::exists(directory_path, ec) || !fs::is_directory(directory_path, ec)) {
    if (skipped_duplicates) *skipped_duplicates = 0;
    return 0;
  }

  for (const auto& entry : fs::recursive_directory_iterator(
           directory_path, fs::directory_options::skip_permission_denied, ec)) {
    if (!entry.is_regular_file(ec)) continue;
    const auto& p = entry.path();
    const auto ext = p.extension().string();
    const auto fname = p.filename().string();
    const auto fsize = entry.file_size(ec);

    if (is_audio_ext(ext)) {
      Track t;
      t.id = "trk-fs-" + std::to_string(tracks_.size() + added + 1);
      t.title = p.stem().string();
      t.artist = "Local Artist";
      t.album = p.parent_path().filename().string();
      t.folder = p.parent_path().string();
      t.format = to_lower(ext.substr(1));
      std::transform(t.format.begin(), t.format.end(), t.format.begin(),
                     [](unsigned char c) { return static_cast<char>(std::toupper(c)); });
      t.file_path = p.string();
      t.file_name = fname;
      t.file_size = fsize;
      t.duration_sec = 180.0;
      if (add_track(t)) {
        ++added;
      } else {
        ++skipped;
      }
    } else if (is_video_ext(ext)) {
      VideoItem v;
      v.id = "vid-fs-" + std::to_string(videos_.size() + added + 1);
      v.title = p.stem().string();
      v.folder = p.parent_path().string();
      v.format = to_lower(ext.substr(1));
      v.file_path = p.string();
      v.file_name = fname;
      v.file_size = fsize;
      if (add_video(v)) {
        ++added;
      } else {
        ++skipped;
      }
    }
  }

  if (skipped_duplicates) *skipped_duplicates = skipped;
  return added;
}

std::vector<Track> LibraryDatabase::list_tracks(SortField sort, bool ascending) const {
  auto result = tracks_;
  std::sort(result.begin(), result.end(), [&](const Track& a, const Track& b) {
    bool less = false;
    switch (sort) {
      case SortField::Title: less = to_lower(a.title) < to_lower(b.title); break;
      case SortField::Artist: less = to_lower(a.artist) < to_lower(b.artist); break;
      case SortField::Album: less = to_lower(a.album) < to_lower(b.album); break;
      case SortField::Duration: less = a.duration_sec < b.duration_sec; break;
    }
    return ascending ? less : !less;
  });
  return result;
}

std::vector<Track> LibraryDatabase::search_tracks(const std::string& query) const {
  const auto q = to_lower(query);
  if (q.empty()) return tracks_;
  std::vector<Track> out;
  for (const auto& t : tracks_) {
    if (to_lower(t.title).find(q) != std::string::npos ||
        to_lower(t.artist).find(q) != std::string::npos ||
        to_lower(t.album).find(q) != std::string::npos) {
      out.push_back(t);
    }
  }
  return out;
}

std::vector<VideoItem> LibraryDatabase::list_videos() const {
  return videos_;
}

const Track* LibraryDatabase::find_track(const std::string& id) const {
  for (const auto& t : tracks_) {
    if (t.id == id) return &t;
  }
  return nullptr;
}

bool LibraryDatabase::toggle_favorite(const std::string& track_id) {
  for (auto& t : tracks_) {
    if (t.id == track_id) {
      t.is_favorite = !t.is_favorite;
      return t.is_favorite;
    }
  }
  return false;
}

Playlist LibraryDatabase::create_playlist(const std::string& name, const std::string& description) {
  Playlist pl;
  pl.id = "pl-" + std::to_string(playlists_.size() + 1);
  pl.name = name;
  pl.description = description;
  playlists_.push_back(pl);
  return pl;
}

bool LibraryDatabase::add_track_to_playlist(const std::string& playlist_id,
                                            const std::string& track_id) {
  for (auto& pl : playlists_) {
    if (pl.id == playlist_id) {
      if (std::find(pl.track_ids.begin(), pl.track_ids.end(), track_id) == pl.track_ids.end()) {
        pl.track_ids.push_back(track_id);
      }
      return true;
    }
  }
  return false;
}

std::string LibraryDatabase::export_json() const {
  std::ostringstream ss;
  ss << "{\"trackCount\":" << tracks_.size()
     << ",\"videoCount\":" << videos_.size()
     << ",\"playlistCount\":" << playlists_.size()
     << ",\"tracks\":[";
  for (std::size_t i = 0; i < tracks_.size(); ++i) {
    const auto& t = tracks_[i];
    if (i > 0) ss << ',';
    ss << "{\"id\":\"" << json_escape(t.id)
       << "\",\"title\":\"" << json_escape(t.title)
       << "\",\"artist\":\"" << json_escape(t.artist)
       << "\",\"format\":\"" << json_escape(t.format)
       << "\",\"sampleRate\":" << t.sample_rate << '}';
  }
  ss << "]}";
  return ss.str();
}

} // namespace xedo
