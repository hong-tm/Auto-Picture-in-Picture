"use strict";

// Fenced-region guards. The header and the two browser-specific branches are
// protected from accidental changes. The lifecycle listener is covered by its
// own behavior tests because this authorized optimization replaces unload.
//
// These guards pass on unmodified v1.4 and must stay green through the chain.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const PIP_SOURCE = fs.readFileSync(path.join(__dirname, "..", "pip.js"), "utf8");
const PIP_LINES = PIP_SOURCE.split("\n");

const VERSION_LINE = /^\s*\/\/\s*@version\s+1\.(4|5|6|7)(\.\d+)?\s*$/;

const HEADER = [
	"// ==UserScript==",
	"// @name         Auto Picture-in-Picture",
	"// @namespace    http://tampermonkey.net/",
	"// @version      1.4",
	"// @description  Automatically enables picture-in-picture mode for YouTube and Bilibili with improved Edge and Brave support",
	"// @author       hong-tm",
	"// @license      MIT",
	"// @icon         https://raw.githubusercontent.com/hong-tm/blog-image/main/picture-in-picture.svg",
	"// @match        https://www.youtube.com/*",
	"// @match        https://music.youtube.com/*",
	"// @match        https://www.bilibili.com/*",
	"// @match        https://live.bilibili.com/*",
	"// @grant        GM_log",
	"// @grant        GM_registerMenuCommand",
	"// @grant        GM_unregisterMenuCommand",
	"// @grant        GM_getValue",
	"// @grant        GM_setValue",
	"// @run-at       document-start",
	"// @downloadURL https://update.greasyfork.org/scripts/516762/Auto%20Picture-in-Picture.user.js",
	"// @updateURL https://update.greasyfork.org/scripts/516762/Auto%20Picture-in-Picture.meta.js",
	"// ==/UserScript==",
];

// pip.js:158-161 (brave detection branch)
const BRAVE_BLOCK = [
	"\t\t\t\tisBrave:",
	"\t\t\t\t\twindow.navigator.brave?.isBrave ||",
	'\t\t\t\t\tua.includes("Brave") ||',
	'\t\t\t\t\tdocument.documentElement.dataset.browserType === "brave",',
].join("\n");

// pip.js:390-396 (Brave/Edge play branch)
const PLAY_BRANCH = [
	"\t\t\t\tif (BrowserDetector.isBrave || BrowserDetector.isEdge) {",
	"\t\t\t\t\tvideo.focus();",
	"\t\t\t\t\tawait new Promise((resolve) => setTimeout(resolve, 200));",
	"\t\t\t\t\tif (video.paused) {",
	"\t\t\t\t\t\tawait video.play().catch(() => {});",
	"\t\t\t\t\t}",
	"\t\t\t\t}",
].join("\n");

// pip.js:656-663 (page lifecycle listener)
const PAGEHIDE_LISTENER = [
	"\t// Cleanup after a real page leave, but keep the controller for bfcache.",
	"\twindow.addEventListener(",
	'\t\t"pagehide",',
	"\t\t(event) => {",
	"\t\t\tif (!event.persisted) pipController.cleanup();",
	"\t\t},",
	"\t\t{ passive: true }",
	"\t);",
].join("\n");

module.exports = {
	register(t) {
		t.test("header lines are intact (only @version may change)", () => {
			assert.ok(PIP_LINES.length >= HEADER.length, "pip.js must cover the header");
			for (let i = 0; i < HEADER.length; i++) {
				if (i === 3) {
					assert.match(PIP_LINES[i], VERSION_LINE, "@version must be 1.4.x through 1.7.x");
				} else {
					assert.equal(PIP_LINES[i], HEADER[i], `header line ${i + 1} must be unchanged`);
				}
			}
		});

		t.test("fenced brave detection block is byte-identical", () => {
			assert.ok(PIP_SOURCE.includes(BRAVE_BLOCK), "brave block (pip.js:158-161) must stay verbatim");
		});

		t.test("fenced Brave/Edge play branch is byte-identical", () => {
			assert.ok(PIP_SOURCE.includes(PLAY_BRANCH), "Brave/Edge play branch (pip.js:390-396) must stay verbatim");
		});

		t.test("pagehide listener remains paired with lifecycle tests", () => {
			assert.ok(PIP_SOURCE.includes(PAGEHIDE_LISTENER), "pagehide listener must stay paired with lifecycle tests");
		});
	},
};
