"use strict";

// v1.7.0 opt-in Alt+P hotkey and the "Show PiP diagnostics" command. The
// hotkey is an explicit user action: it ignores the master switch, runs only
// in the top frame, never claims a browser-owned window, and a deliberate
// close keeps the next hide from reopening PiP. Diagnostics record one last
// attempt; suppressed entries are not attempts.

const assert = require("node:assert/strict");
const { createWorld } = require("./harness.js");

async function ready(options = {}) {
	const w = createWorld({
		host: "youtube.com",
		videos: [{ selectors: [".html5-main-video"], playing: true }],
		...options,
		settings: { enabled: true, closeOnReturn: true, hotkey: true, ...options.settings },
	});
	w.flushMutations();
	await w.tick(600);
	return w;
}

const command = (w, fragment) => w.menu.find((c) => c.label.includes(fragment));
const requests = (w) => w.calls.rPiP[w.videos[0]] || 0;
const diagnostics = (w) => {
	command(w, "Show PiP diagnostics").fn();
	return w.calls.prompt.at(-1).value;
};

module.exports = { register(t) {
	t.test("the hotkey is off by default and the key press passes through", async () => {
		const w = createWorld({
			host: "youtube.com",
			videos: [{ selectors: [".html5-main-video"], playing: true }],
		});
		await w.tick(600);
		const event = w.pressKey();
		await w.tick(1);
		assert.equal(requests(w), 0);
		assert.equal(event.defaultPrevented, false);
		assert.ok(command(w, "PiP hotkey (Alt+P): OFF"));
	});

	t.test("the menu switch turns the hotkey on", async () => {
		const w = await ready({ settings: { hotkey: false } });
		command(w, "PiP hotkey").fn();
		assert.ok(command(w, "PiP hotkey (Alt+P): ON"));
		w.pressKey();
		await w.tick(1);
		assert.equal(w.document.pictureInPictureElement, w.videos[0]);
	});

	t.test("Alt+P opens PiP on a visible page and closes it again", async () => {
		const w = await ready();
		const event = w.pressKey();
		await w.tick(1);
		assert.equal(event.defaultPrevented, true);
		assert.equal(w.document.pictureInPictureElement, w.videos[0]);
		w.pressKey();
		await w.tick(1);
		assert.equal(w.document.pictureInPictureElement, null);
		assert.equal(w.calls.exit, 1);
	});

	t.test("other keys, untrusted events, repeats, and text fields are ignored", async () => {
		const w = await ready();
		const skipped = [
			{ isTrusted: false },
			{ code: "KeyO" },
			{ altKey: false },
			{ shiftKey: true },
			{ ctrlKey: true },
			{ metaKey: true },
			{ repeat: true },
			{ target: { tagName: "INPUT" } },
			{ target: { tagName: "TEXTAREA" } },
			{ target: { tagName: "DIV", isContentEditable: true } },
		];
		for (const fields of skipped) {
			const event = w.pressKey(fields);
			assert.equal(event.defaultPrevented, false, JSON.stringify(fields));
		}
		await w.tick(1);
		assert.equal(requests(w), 0);
	});

	t.test("only the top frame listens for the key", async () => {
		const top = await ready();
		assert.equal(top.listeners(top.window, "keydown"), 1);
		for (const frame of [{ subframe: true }, { crossOriginTop: true }]) {
			const w = await ready(frame);
			assert.equal(w.listeners(w.window, "keydown"), 0, JSON.stringify(frame));
		}
	});

	t.test("cleanup removes the key listener", async () => {
		const w = await ready();
		w.window.dispatch("pagehide", { type: "pagehide", persisted: false });
		assert.equal(w.listeners(w.window, "keydown"), 0);
	});

	t.test("the hotkey works with the master switch off", async () => {
		const w = await ready({ settings: { enabled: false } });
		w.pressKey();
		await w.tick(1);
		assert.equal(w.document.pictureInPictureElement, w.videos[0]);
	});

	t.test("a hotkey window is script-owned: return closes it at once", async () => {
		const w = await ready();
		w.pressKey();
		await w.tick(1);
		w.setHidden(true);
		await w.tick(600);
		assert.equal(requests(w), 1, "an open window is not requested again");
		w.setHidden(false);
		await w.tick(1);
		assert.equal(w.document.pictureInPictureElement, null, "no 1 s browser yield");
	});

	t.test("a hotkey window stays open on return when close-on-return is off", async () => {
		const w = await ready({ keepPipOnDetach: true, settings: { closeOnReturn: false } });
		w.pressKey();
		await w.tick(1);
		w.setHidden(true);
		await w.tick(600);
		w.setHidden(false);
		await w.tick(1500);
		assert.equal(w.document.pictureInPictureElement, w.videos[0]);
	});

	t.test("the hotkey does not close a browser-owned window during the return grace", async () => {
		const w = await ready();
		const handler = w.calls.setActionHandler
			.filter((c) => c.action === "enterpictureinpicture").pop().handler;
		w.setHidden(true);
		await handler({ enterPictureInPictureReason: "useraction" });
		w.setHidden(false);
		w.pressKey();
		await w.tick(1);
		assert.equal(w.calls.exit, 0, "the browser may be closing it; never race");
	});

	t.test("a hidden-page window the browser leaves open can be closed with the hotkey after the grace", async () => {
		// Close on return off: nothing else will close a hidden-page window.
		const w = await ready({ settings: { closeOnReturn: false } });
		w.navigator.userActivation = { isActive: true };
		w.setHidden(true);
		w.navigator.userActivation.isActive = false;
		await w.tick(0);
		assert.equal(w.document.pictureInPictureElement, w.videos[0]);
		w.setHidden(false);
		await w.tick(500);
		w.pressKey();
		await w.tick(1);
		assert.equal(w.calls.exit, 0, "inside the grace the browser may still close it");
		await w.tick(500);
		w.pressKey();
		await w.tick(1);
		assert.equal(w.calls.exit, 1);
		assert.equal(w.document.pictureInPictureElement, null);
	});

	t.test("closing with the hotkey keeps the next hide from reopening", async () => {
		const w = await ready();
		w.pressKey();
		await w.tick(1);
		w.pressKey();
		await w.tick(1);
		w.setHidden(true);
		await w.tick(600);
		assert.equal(requests(w), 1);
		assert.equal(w.document.pictureInPictureElement, null);
		w.setHidden(false);
		await w.tick(1);
		w.setHidden(true);
		await w.tick(600);
		assert.equal(requests(w), 2, "a return clears the dismissal");
	});

	t.test("native auto PiP does not reopen a window closed with the hotkey", async () => {
		const w = await ready();
		const handler = () => w.calls.setActionHandler
			.filter((c) => c.action === "enterpictureinpicture").pop().handler;
		w.pressKey();
		await w.tick(1);
		w.pressKey();
		await w.tick(1);
		w.setHidden(true);
		await handler()({ enterPictureInPictureReason: "contentoccluded" });
		assert.equal(w.document.pictureInPictureElement, null);
		await handler()({ enterPictureInPictureReason: "useraction" });
		assert.equal(w.document.pictureInPictureElement, w.videos[0], "the browser PiP button still works");
	});

	t.test("Alt+P during the browser's 1 s yield waits; a new hotkey window survives the old timer", async () => {
		const w = await ready();
		const handler = w.calls.setActionHandler
			.filter((c) => c.action === "enterpictureinpicture").pop().handler;
		w.setHidden(true);
		await handler({ enterPictureInPictureReason: "contentoccluded" });
		w.setHidden(false);
		await w.tick(1);
		w.pressKey();
		await w.tick(1);
		assert.equal(w.calls.exit, 0, "never race the browser's own close");
		w.userLeavePip();
		w.pressKey();
		await w.tick(1);
		assert.equal(w.document.pictureInPictureElement, w.videos[0]);
		await w.tick(1500);
		assert.equal(w.document.pictureInPictureElement, w.videos[0], "the stale yield timer must not close it");
	});

	t.test("a press during a pending request is skipped and leaves the last record", async () => {
		const w = await ready({ videos: [] });
		w.pressKey();
		await w.tick(1);
		assert.match(diagnostics(w), /last attempt: manual no-video/);
		// An automatic entry that is still looking for the video when the
		// page returns ends as a suppression and records nothing.
		w.setHidden(true);
		await w.tick(400);
		w.setHidden(false);
		w.pressKey();
		await w.tick(3000);
		assert.match(diagnostics(w), /last attempt: manual no-video/);
		assert.equal(w.document.pictureInPictureElement, null);
	});

	t.test("a refused request shows its error in diagnostics", async () => {
		const w = await ready();
		w.videos[0].requestPictureInPicture = () => Promise.reject(
			Object.assign(new Error("needs a gesture"), { name: "NotAllowedError" })
		);
		w.pressKey();
		await w.tick(1);
		assert.match(diagnostics(w), /last attempt: manual rejected \(NotAllowedError\), hidden=false/);
	});

	t.test("a browser action queued behind a failed hotkey request runs after it", async () => {
		const w = await ready();
		const video = w.videos[0];
		const original = video.requestPictureInPicture;
		let fail;
		video.requestPictureInPicture = function () {
			video.requestPictureInPicture = original;
			return new Promise((resolve, reject) => {
				fail = () => reject(Object.assign(new Error("no gesture"), { name: "NotAllowedError" }));
			});
		};
		w.pressKey();
		w.setHidden(true);
		const handler = w.calls.setActionHandler
			.filter((c) => c.action === "enterpictureinpicture").pop().handler;
		await handler({ enterPictureInPictureReason: "contentoccluded" });
		assert.equal(w.document.pictureInPictureElement, null, "queued behind the hotkey request");
		fail();
		await w.tick(1);
		assert.equal(w.document.pictureInPictureElement, video);
		assert.match(diagnostics(w), /last attempt: browser opened, hidden=true/);
	});

	t.test("a browser without the PiP API records unsupported", async () => {
		const manual = await ready();
		manual.document.pictureInPictureEnabled = false;
		manual.pressKey();
		await manual.tick(1);
		assert.match(diagnostics(manual), /last attempt: manual unsupported, hidden=false/);

		const auto = await ready();
		auto.document.pictureInPictureEnabled = false;
		auto.setHidden(true);
		await auto.tick(600);
		assert.match(diagnostics(auto), /last attempt: auto unsupported, hidden=true/);
	});

	t.test("diagnostics list the environment in a fixed order", async () => {
		const w = await ready();
		const text = diagnostics(w);
		const keys = text.split(" | ").map((line) => line.split(/[: ]/)[0]);
		assert.deepEqual(keys, ["Auto", "browser", "PiP", "Media", "settings", "top", "video", "state", "last", "last"]);
		assert.match(text, /settings: auto=true closeOnReturn=true hotkey=true/);
		assert.match(text, /video found: yes/);
		assert.match(text, /last attempt: none/);
		assert.match(text, /last skip: none/);
		assert.doesNotMatch(text, /youtube|https?:/, "no page address");
	});

	t.test("diagnostics still find the video after a site navigation drops the cache", async () => {
		const w = await ready();
		w.window.dispatch("yt-navigate-finish", { type: "yt-navigate-finish" });
		await w.tick(1100);
		assert.match(diagnostics(w), /video found: yes/);
	});

	t.test("diagnostics log the same single line they show for copying", async () => {
		const w = await ready();
		const text = diagnostics(w);
		assert.ok(w.logs.includes("INFO [PiP Diagnostics] " + text), w.logs.filter((l) => l.startsWith("INFO")).join("\n"));
	});

	t.test("diagnostics record automatic outcomes, not suppressions", async () => {
		const w = await ready({ settings: { enabled: false } });
		w.setHidden(true);
		await w.tick(600);
		w.setHidden(false);
		await w.tick(1);
		assert.match(diagnostics(w), /last attempt: none/, "a switched-off entry is no attempt");
		assert.match(diagnostics(w), /last skip: auto switch-off, hidden=true/);

		const paused = await ready({ videos: [{ selectors: [".html5-main-video"], playing: false }] });
		paused.setHidden(true);
		await paused.tick(600);
		assert.match(diagnostics(paused), /last attempt: auto not-playing, hidden=true/);

		const opened = await ready();
		opened.setHidden(true);
		await opened.tick(600);
		assert.match(diagnostics(opened), /last attempt: auto opened, hidden=true/);
	});
} };
