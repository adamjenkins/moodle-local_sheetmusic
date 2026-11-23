# Changelog

All notable changes to `local_sheetmusic` are documented here.
The full history is in [`changelog.md`](changelog.md).

## [0.3.1] - 2026-11-23

### Fixed

- **A score no longer grows when you press play.** Pressing play draws the score again so that
  the notes can be followed while it plays, and that second drawing lost the fixed staff size
  added in 0.3.0, so the score filled the width of the page. It now keeps the size it had.
  Reported, with the fix, in local_sheetmusic issue #1. Only this plugin changes: upgrade it on
  its own; `filter_sheetmusic` 0.3.0 and `tiny_sheetmusic` 0.2.0 stay as they are.
