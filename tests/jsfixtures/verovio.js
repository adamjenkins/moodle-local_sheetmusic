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
 * Installs the real vendored Verovio engine as the engraver's toolkit, under node.
 *
 * The browser fetches the engine over HTTP from a wwwroot-based URL, which node cannot
 * resolve; everything downstream of this factory is the production code path. Importing this
 * module has no cost until something actually engraves, because the engraver only calls the
 * factory on first use.
 *
 * @copyright  2026 Adam Jenkins <adam@wisecat.net>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {setEngineFactory, setToolkitFactory} from 'local_sheetmusic/engraver';

const build = async () => {
    const [{default: createVerovioModule}, {VerovioToolkit, enableLog, LOG_OFF}] = await Promise.all([
        import('../../thirdparty/verovio/verovio-module.js'),
        import('../../thirdparty/verovio/verovio.js'),
    ]);
    const module = await createVerovioModule();
    const toolkit = new VerovioToolkit(module);
    enableLog(LOG_OFF, module);
    return toolkit;
};

setToolkitFactory(build);

// Playback and MIDI export each run on an engine of their own, because Verovio's ABC importer
// keeps the last non-empty key signature it read in engine-wide state. Every call must build a
// new one, or the tests would pass while production leaked.
setEngineFactory(build);
