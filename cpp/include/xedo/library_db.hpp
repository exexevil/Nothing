#ifndef XEDO_LIBRARY_DB_HPP
#define XEDO_LIBRARY_DB_HPP

#include "xedo/types.hpp"

#include <string>
#include <vector>

namespace xedo {

class LibraryDatabase {
public:
  LibraryDatabase();

  void seed_defaults();

  // Scans a local directory recursively for audio and video media files,
  // skipping duplicates matching (file_name + file_size) or (title + artist + duration).
  std::size_t scan_directory(const std::string& directory_path, std::size_t* skipped_duplicates = nullptr);

  bool add_track(const Track& track);
  bool add_video(const VideoItem& video);

  std::vector<Track> list_tracks(SortField sort = SortField::Title, bool ascending = true) const;
  std::vector<Track> search_tracks(const std::string& query) const;
  std::vector<VideoItem> list_videos() const;

  const Track* find_track(const std::string& id) const;
  bool toggle_favorite(const std::string& track_id);

  Playlist create_playlist(const std::string& name, const std::string& description = "");
  bool add_track_to_playlist(const std::string& playlist_id, const std::string& track_id);
  const std::vector<Playlist>& playlists() const { return playlists_; }

  std::string export_json() const;

private:
  std::vector<Track> tracks_;
  std::vector<VideoItem> videos_;
  std::vector<Playlist> playlists_;

  bool is_duplicate_track(const Track& candidate) const;
  bool is_duplicate_video(const VideoItem& candidate) const;
};

} // namespace xedo

#endif // XEDO_LIBRARY_DB_HPP
