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
 * The cleaning every engraving passes through before it reaches the page.
 *
 * Verovio escapes what it copies from a score today, so a real engraving never carries any of
 * this. The test feeds the cleaner the markup a compromised or changed engraver could produce,
 * and checks that nothing able to run script or fetch from elsewhere survives, while Verovio's
 * own `#` references to its glyph definitions do.
 *
 * Run with: node tests/jsfixtures/svg.spec.js
 *
 * @copyright  2026 Adam Jenkins <adam@wisecat.net>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import assert from 'node:assert';
import './dom.js';
import {cleanSvg, showSvg} from 'local_sheetmusic/svg';
import {render, setToolkitFactory} from 'local_sheetmusic/engraver';
import {finishes} from './spec.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';

const HOSTILE = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"'
    + ' viewBox="0 0 100 50" onload="alert(1)">'
    + '<defs><symbol id="E050-1"><path d="M0 0L1 1"/></symbol></defs>'
    + '<script>alert(2)</script>'
    + '<g class="system" onclick="alert(3)" onMouseOver="alert(4)">'
    + '<use xlink:href="#E050-1" x="10" y="10"/>'
    + '<use href="#E050-1" x="20" y="10"/>'
    + '<a xlink:href="javascript:alert(5)"><text>title</text></a>'
    + '<a href=" javascript:alert(6)"><text>composer</text></a>'
    + '<image href="https://example.invalid/track.png" width="1" height="1"/>'
    + '<g><script type="text/javascript">alert(7)</script></g>'
    + '</g>'
    + '<foreignObject width="10" height="10"><div xmlns="http://www.w3.org/1999/xhtml"'
    + ' onmouseover="alert(8)">hi</div></foreignObject>'
    + '</svg>';

const done = finishes('svg');

const run = async() => {
    const clean = cleanSvg(HOSTILE);
    assert.ok(clean, 'a well-formed SVG comes back');
    assert.strictEqual(clean.namespaceURI, SVG_NS, 'as an SVG element, not an unknown HTML one');
    assert.strictEqual(clean.ownerDocument, document, 'owned by the page, ready to insert');

    assert.strictEqual(clean.querySelectorAll('script').length, 0, 'every script element is gone, nested ones too');
    assert.strictEqual(clean.getElementsByTagNameNS(SVG_NS, 'foreignObject').length, 0, 'foreignObject is gone');
    assert.ok(!clean.outerHTML.includes('alert(8)'), 'and the HTML inside it went with it');

    const handlers = [clean, ...clean.querySelectorAll('*')]
        .flatMap((element) => [...element.attributes])
        .filter((attribute) => attribute.name.toLowerCase().startsWith('on'));
    assert.deepStrictEqual(handlers.map((attribute) => attribute.name), [], 'no on* attribute survives, in any case');

    assert.ok(!clean.outerHTML.includes('javascript:'), 'javascript: links are gone, padded or not');
    assert.ok(!clean.outerHTML.includes('example.invalid'), 'and so is an href to anywhere outside the SVG');

    const uses = [...clean.getElementsByTagNameNS(SVG_NS, 'use')];
    assert.strictEqual(uses.length, 2, 'the glyph references are still there');
    assert.strictEqual(uses[0].getAttributeNS(XLINK_NS, 'href'), '#E050-1', 'an xlink:href to a glyph is kept');
    assert.strictEqual(uses[1].getAttribute('href'), '#E050-1', 'and so is a plain href to one');
    assert.strictEqual(clean.querySelectorAll('text').length, 2, 'text inside a stripped link stays readable');
    assert.strictEqual(clean.getAttribute('viewBox'), '0 0 100 50', 'ordinary attributes are left alone');

    // showSvg replaces what the container held, which is what innerHTML did before.
    const figure = document.createElement('div');
    figure.textContent = 'the previous engraving';
    const shown = showSvg(figure, HOSTILE);
    assert.strictEqual(figure.firstChild, shown, 'the cleaned SVG is the container\'s only child');
    assert.strictEqual(figure.childNodes.length, 1, 'and the old contents are gone');
    assert.strictEqual(figure.querySelectorAll('script').length, 0, 'and it is the cleaned one');

    // Anything that is not an SVG document inserts nothing at all.
    assert.strictEqual(cleanSvg('<img src="x" onerror="alert(9)">'), null, 'HTML is not an SVG');
    assert.strictEqual(cleanSvg('<svg'), null, 'nor is a broken document');
    assert.strictEqual(showSvg(figure, 'not markup'), null, 'and showing one leaves the container empty');
    assert.strictEqual(figure.childNodes.length, 0, 'rather than holding the text as markup');

    // The engraver no longer hands an unknown format to Verovio's auto-detection.
    setToolkitFactory(() => ({
        setOptions() {},
        loadData() {
            return true;
        },
        renderToSVG() {
            return '<svg xmlns="http://www.w3.org/2000/svg"></svg>';
        },
    }));
    await assert.rejects(() => render('<mei/>', 'mei', {}), /unknown score format/, 'MEI is not guessed at');
    await assert.rejects(() => render('**kern', 'humdrum', {}), /unknown score format/, 'nor is Humdrum');
    assert.ok((await render('X:1\nK:C\n|C|', 'abc', {})).svg.includes('<svg'), 'a known format still engraves');
    setToolkitFactory(null);

    done('script, foreignObject, on* and outside hrefs removed; glyph references kept; no auto format');
};

run();
