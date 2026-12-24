# Changelog

All notable changes to `local_sheetmusic` are documented here.
The full history is in [`changelog.md`](changelog.md).

## [0.3.2] - 2026-12-24

### Fixed

- **A very large text file can no longer freeze the editor.** MIDI and MusicXML files over 5 MB
  were already refused, but a plain-text ABC file of any size was read in full, which could hang
  the author's browser tab. Every imported file is now checked for size before it is read, and an
  ABC file over 50 KB is refused with a message, because a score that large could not be saved.

### Changed

- **Import messages can be translated.** What the editor says when an import, a preview or an
  export fails, and the list of things an import had to assume (a missing time signature, a
  guessed key, notes that had to be dropped), now come from the language pack instead of being
  written in English in the code, so a translated site shows them in its own language.
- **Scores are checked before they are put on the page.** Every engraved score is now cleaned
  before it is shown: anything in it that could run a script, or load something from another
  site, is removed. Nothing like that can get into a score today; this makes sure a future
  version of the music engine cannot change that. Scores marked with an unknown format are no
  longer guessed at; they show their text as they do when a score cannot be drawn.
- **Pages with many scores stay responsive.** Scores that come into view together are now drawn
  one after another, with the page handed back in between, instead of all at once.
- Only this plugin changes: upgrade it on its own; `filter_sheetmusic` and `tiny_sheetmusic` stay
  as they are.

## [0.3.1] - 2026-11-23

### Fixed

- **A score no longer grows when you press play.** Pressing play draws the score again so that
  the notes can be followed while it plays, and that second drawing lost the fixed staff size
  added in 0.3.0, so the score filled the width of the page. It now keeps the size it had.
  Reported, with the fix, by mattgig (Matthias Giger) in local_sheetmusic issue #1. Only this
  plugin changes: upgrade it on its own; `filter_sheetmusic` 0.3.0 and `tiny_sheetmusic` 0.2.0
  stay as they are.
