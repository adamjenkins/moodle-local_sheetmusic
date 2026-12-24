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
 * What the engine tells an author, as language string keys rather than sentences.
 *
 * The importers, the engraver and the exporters run with no language strings of their own: they
 * are pure modules, tested under bare node, and loading core/str would tie them to a page. So a
 * failure the author will read is thrown as a Problem carrying a string key from
 * `lang/en/local_sheetmusic.php` and its placeholder value, and a warning is pushed as the same
 * `{key, a}` pair. The editor surface, which already holds the strings, turns both into words
 * with explain().
 *
 * Errors that only a programming mistake can raise (a missing container, a command the model does
 * not know, pixel data of the wrong length from our own rasteriser) stay plain English Errors: an
 * author never sees them, and a developer reading the console needs the detail.
 *
 * @module     local_sheetmusic/problem
 * @copyright  2026 Adam Jenkins <adam@wisecat.net>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * A failure an author will read, named by its language string.
 */
export class Problem extends Error {
    /**
     * Name the failure.
     *
     * @param {string} key A string key in local_sheetmusic's language pack.
     * @param {*} a The value for the string's {$a}, or an object for its {$a->name} placeholders.
     */
    constructor(key, a = null) {
        // The message is what the console shows a developer; the author sees the string.
        super(`local_sheetmusic: ${key}${a === null ? '' : ` ${JSON.stringify(a)}`}`);
        this.name = 'Problem';
        this.key = key;
        this.a = a;
    }
}

/**
 * Name something an import had to assume, by its language string.
 *
 * @param {string} key A string key in local_sheetmusic's language pack.
 * @param {*} a The value for the string's placeholders.
 * @returns {object} {key, a}.
 */
export const notice = (key, a = null) => ({key, a});

/**
 * Put a value into a language string, the way get_string() would.
 *
 * @param {string} template The language string.
 * @param {*} a A scalar for {$a}, or an object for {$a->name}.
 * @returns {string} The filled string.
 */
const fillString = (template, a) => {
    if (a !== null && typeof a === 'object') {
        return String(template).replace(/\{\$a->(\w+)\}/g, (match, name) => (name in a ? String(a[name]) : match));
    }
    return a === null || a === undefined ? String(template) : String(template).replace('{$a}', String(a));
};

/**
 * Turn a Problem, a warning or anything else thrown into words for the author.
 *
 * @param {object} strings String key to text, as the editor fetched them.
 * @param {*} item A Problem, a {key, a} warning, an Error or a string.
 * @returns {string} What to show.
 */
export const explain = (strings, item) => {
    if (item && typeof item.key === 'string' && strings && typeof strings[item.key] === 'string') {
        return fillString(strings[item.key], item.a === undefined ? null : item.a);
    }
    if (item && item.message) {
        return item.message;
    }
    return String(item);
};
