// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * The size bounds on an imported file, for every kind of file.
 *
 * MIDI and MusicXML were bounded from the start, but a plain-text ABC file was decoded and
 * normalised whatever its size, so an author who picked a very large text file froze their own
 * tab. ABC is stored as it was written, so it is held to the bound on a stored score rather than
 * the looser bound on an import.
 *
 * Run with: node tests/jsfixtures/importing.spec.js
 *
 * @copyright  2026 Adam Jenkins <adam@wisecat.net>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import assert from 'node:assert';
import './dom.js';
import {parseOnly} from './abcjs.js';
import {parseMidi} from './midifile.js';
import {importBytes} from 'local_sheetmusic/editor/importing';
import {setParser as setAbcParser} from 'local_sheetmusic/abc';
import {setParser as setMidiParser} from 'local_sheetmusic/midi';
import {MAX_IMPORT_BYTES, MAX_SOURCE_BYTES} from 'local_sheetmusic/limits';
import {finishes} from './spec.js';

setAbcParser(parseOnly);
setMidiParser(parseMidi);

const TUNE = 'X:1\nM:4/4\nK:G\n|GABc dedB|\n';

/**
 * ABC text of exactly the given length, padded with a comment line.
 *
 * @param {number} length The byte length wanted.
 * @returns {Uint8Array} The file's bytes.
 */
const abcOfLength = (length) => new TextEncoder().encode(TUNE + '%'.repeat(length - TUNE.length));

const done = finishes('importing');

const run = async() => {
    // A plain-text ABC file one byte past the stored-score bound is refused before it is read.
    await assert.rejects(
        () => importBytes('huge.abc', abcOfLength(MAX_SOURCE_BYTES + 1)),
        (error) => error.key === 'editorerrsourcesize',
        'an ABC file past MAX_SOURCE_BYTES is refused'
    );

    // So is one with no extension, which is detected as ABC from its content.
    await assert.rejects(
        () => importBytes('pasted', abcOfLength(MAX_SOURCE_BYTES + 1)),
        (error) => error.key === 'editorerrsourcesize',
        'ABC detected from its content is held to the same bound'
    );

    // Anything past the import bound is refused at the top, whatever kind it is.
    const midi = new Uint8Array(MAX_IMPORT_BYTES + 1);
    midi.set([0x4d, 0x54, 0x68, 0x64]);
    await assert.rejects(
        () => importBytes('big.mid', midi),
        (error) => error.key === 'editorerrfilesize',
        'a MIDI file past MAX_IMPORT_BYTES is refused'
    );

    // The bound is a ceiling, not a refusal: an ABC file of exactly the bound still imports.
    const fits = await importBytes('fits.abc', abcOfLength(MAX_SOURCE_BYTES));
    assert.strictEqual(fits.kind, 'abc', 'an ABC file at the bound is read as ABC');
    assert.ok(fits.source.includes('K:G'), 'and its text comes through');

    done('ABC bounded by MAX_SOURCE_BYTES, every kind by MAX_IMPORT_BYTES');
};

run();
