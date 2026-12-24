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
 * Putting an engraved score into the page without trusting the engraver's output.
 *
 * The SVG is built from score text that anyone who can use the text editor wrote, students
 * included. Verovio escapes every text and attribute value it copies from a score (probed on
 * 6.3.0 with ABC, MusicXML and MEI carrying markup and script), so nothing gets through today.
 * But that guarantee belongs to a vendored library that can change under an upgrade, so the
 * engine does not rely on it alone: every engraving is parsed as SVG, and anything that could
 * run script or load something from elsewhere is removed before it reaches the document.
 *
 * Verovio's own glyph references are `<use xlink:href="#E0A4-...">` into the same SVG, so an
 * href that starts with `#` is kept; every other href is removed.
 *
 * @module     local_sheetmusic/svg
 * @copyright  2026 Adam Jenkins <adam@wisecat.net>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * Elements removed with everything inside them: those that run script or hold HTML, and the
 * animation elements, which can set an href after the attributes have been checked.
 *
 * @type {string[]}
 */
const FORBIDDEN = ['script', 'foreignobject', 'iframe', 'object', 'embed', 'animate', 'set'];

/**
 * Remove anything that could run script or fetch from elsewhere, in place.
 *
 * @param {Element} root The parsed SVG element.
 * @returns {Element} The same element, cleaned.
 */
const scrub = (root) => {
    [...root.querySelectorAll('*')].forEach((element) => {
        if (FORBIDDEN.includes(String(element.localName).toLowerCase())) {
            element.remove();
        }
    });
    [root, ...root.querySelectorAll('*')].forEach((element) => {
        [...element.attributes].forEach((attribute) => {
            const name = attribute.name.toLowerCase();
            const local = String(attribute.localName).toLowerCase();
            if (name.startsWith('on')) {
                element.removeAttributeNode(attribute);
            } else if (local === 'href' && !String(attribute.value).trim().startsWith('#')) {
                element.removeAttributeNode(attribute);
            }
        });
    });
    return root;
};

/**
 * Parse an engraving and clean it.
 *
 * @param {string} svg The SVG markup the engraver returned.
 * @returns {Element|null} The cleaned SVG element, owned by the current document, or null when
 *                         the markup is not an SVG document.
 */
export const cleanSvg = (svg) => {
    const doc = new DOMParser().parseFromString(String(svg), 'image/svg+xml');
    const root = doc.documentElement;
    if (!root || String(root.localName).toLowerCase() !== 'svg' || doc.getElementsByTagName('parsererror').length) {
        return null;
    }
    return document.importNode(scrub(root), true);
};

/**
 * Replace a container's contents with a cleaned engraving.
 *
 * @param {Element} container Where the score goes.
 * @param {string} svg The SVG markup the engraver returned.
 * @returns {Element|null} The inserted SVG element, or null when there was nothing to insert.
 */
export const showSvg = (container, svg) => {
    const clean = cleanSvg(svg);
    container.textContent = '';
    if (clean) {
        container.appendChild(clean);
    }
    return clean;
};
