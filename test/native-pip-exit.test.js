"use strict";

const assert = require("node:assert/strict");
const { createWorld } = require("./harness.js");

async function ready() {
	const w = createWorld({ host: "youtube.com", videos: [
		{ selectors: [".html5-main-video"], playing: true },
	] });
	w.flushMutations();
	await w.tick(600);
	return w;
}

const action = w => w.calls.setActionHandler.find(c => c.action === "enterpictureinpicture").handler;

module.exports = { register(t) {
	t.test("browser-owned PiP returns without a competing script exit for six cycles", async () => {
		const w = await ready();
		for (let cycle = 0; cycle < 6; cycle++) {
			w.setHidden(true);
			await action(w)();
			assert.equal(w.document.pictureInPictureElement, w.videos[0]);
			w.setHidden(false);
			w.window.dispatch("focus");
			await w.tick(0);
			assert.equal(w.calls.exit, 0, "browser return must not also call the page exit API");
			// Native closure arrives after visibility/focus, as in the reporter's trace.
			w.userLeavePip();
			assert.equal(w.document.pictureInPictureElement, null);
		}
		assert.equal(w.calls.rPiP[w.videos[0]], 6);
		assert.deepEqual(w.errors, []);
	});

	t.test("browser-owned PiP the browser leaves open is closed after a grace period", async () => {
		const w = await ready();
		for (let cycle = 0; cycle < 3; cycle++) {
			w.setHidden(true);
			await action(w)();
			w.setHidden(false);
			await w.tick(999);
			assert.equal(w.calls.exit, cycle, "the browser gets the first chance to close");
			await w.tick(1);
			assert.equal(w.calls.exit, cycle + 1);
			assert.equal(w.document.pictureInPictureElement, null);
		}
		assert.deepEqual(w.errors, []);
	});

	t.test("a spontaneous hidden entry left open on return is closed too", async () => {
		const w = await ready();
		w.setHidden(true);
		w.userEnterPip(w.videos[0]);
		w.setHidden(false);
		await w.tick(1000);
		assert.equal(w.calls.exit, 1);
		assert.equal(w.document.pictureInPictureElement, null);
	});

	t.test("a PiP opened after the browser closed its own is not closed by the grace timer", async () => {
		const w = await ready();
		w.setHidden(true);
		await action(w)();
		w.setHidden(false);
		await w.tick(200);
		w.userLeavePip();
		w.userEnterPip(w.videos[0]);
		await w.tick(1000);
		assert.equal(w.calls.exit, 0);
		assert.equal(w.document.pictureInPictureElement, w.videos[0]);
	});

	t.test("hiding again within the grace period keeps browser-owned PiP", async () => {
		const w = await ready();
		w.setHidden(true);
		await action(w)();
		w.setHidden(false);
		await w.tick(500);
		w.setHidden(true);
		await w.tick(1000);
		assert.equal(w.calls.exit, 0);
		assert.equal(w.document.pictureInPictureElement, w.videos[0]);
	});

	t.test("browser ownership applies before the entry promise settles", async () => {
		const w = await ready();
		const video = w.videos[0];
		let settle;
		video.requestPictureInPicture = () => {
			w.userEnterPip(video);
			return new Promise(resolve => { settle = resolve; });
		};
		const pending = action(w)();
		w.setHidden(true);
		w.setHidden(false);
		assert.equal(w.calls.exit, 0);
		w.userLeavePip();
		settle();
		await pending;
		assert.equal(w.calls.exit, 0);
		assert.equal(w.document.pictureInPictureElement, null);
	});

	t.test("a rejected browser entry does not claim a later visible-page window", async () => {
		const w = await ready();
		const video = w.videos[0];
		const original = video.requestPictureInPicture;
		video.requestPictureInPicture = () => Promise.reject(new Error("denied"));
		await action(w)();
		video.requestPictureInPicture = original;
		// A window opened on the visible page: no stale browser claim may
		// delay its close on return.
		w.userEnterPip(video);
		w.setHidden(true);
		await w.tick(600);
		assert.equal(w.document.pictureInPictureElement, video);
		w.setHidden(false);
		await w.tick(0);
		assert.equal(w.calls.exit, 1);
		assert.equal(w.document.pictureInPictureElement, null);
	});

	t.test("a script entry on a hidden page gets the browser-first close (real machine 2026-12-09)", async () => {
		// YouTube Music: a fresh activation let the script's own request open
		// the window on hide; the immediate exit on return raced Chromium's
		// own close and never settled, leaving a black placeholder.
		const w = await ready();
		w.navigator.userActivation = {isActive: true};
		w.setHidden(true);
		w.navigator.userActivation.isActive = false;
		await w.tick(0);
		assert.equal(w.document.pictureInPictureElement, w.videos[0], "script request opened it");
		w.setHidden(false);
		await w.tick(999);
		assert.equal(w.calls.exit, 0, "no exit while the browser may be closing it");
		w.userLeavePip();
		await w.tick(1);
		assert.equal(w.calls.exit, 0, "the browser closed it; the script stays out");
		assert.equal(w.document.pictureInPictureElement, null);
		// Next cycle the browser leaves it open: the script closes after the wait.
		w.navigator.userActivation.isActive = true;
		w.setHidden(true);
		w.navigator.userActivation.isActive = false;
		await w.tick(0);
		w.setHidden(false);
		await w.tick(1000);
		assert.equal(w.calls.exit, 1);
		assert.equal(w.document.pictureInPictureElement, null);
		assert.deepEqual(w.errors, []);
	});

	t.test("a browser action on a hidden page gives the browser the return close", async () => {
		const w = await ready();
		w.setHidden(true);
		await w.tick(600);
		assert.equal(w.document.pictureInPictureElement, w.videos[0]);
		await action(w)({enterPictureInPictureReason: "contentoccluded"});
		w.setHidden(false);
		await w.tick(0);
		// The browser's auto PiP engaged for this cycle, so it closes the window
		// on return; a racing script exit can hang PiP (real-machine 2026-11-11).
		assert.equal(w.calls.exit, 0, "browser-first wait, no racing exit");
		await w.tick(1000);
		assert.equal(w.calls.exit, 1, "the browser left it open; the script closes after the wait");
		assert.equal(w.document.pictureInPictureElement, null);
	});

	t.test("a useraction on a hidden page takes the same browser-first close", async () => {
		const w = await ready();
		w.setHidden(true);
		await w.tick(600);
		assert.equal(w.document.pictureInPictureElement, w.videos[0]);
		await action(w)({enterPictureInPictureReason: "useraction"});
		w.setHidden(false);
		await w.tick(0);
		assert.equal(w.calls.exit, 0, "not gated on reason: browser-first wait either way");
		await w.tick(1000);
		assert.equal(w.calls.exit, 1, "the browser did not close it; the script does");
		assert.equal(w.document.pictureInPictureElement, null);
	});

	t.test("a browser action on a visible page does not take over an open window", async () => {
		const w = await ready();
		w.userEnterPip(w.videos[0]);
		await action(w)({enterPictureInPictureReason: "contentoccluded"});
		w.setHidden(true);
		await w.tick(0);
		w.setHidden(false);
		await w.tick(0);
		assert.equal(w.calls.exit, 1, "still script-owned: closes at once on return");
	});

	t.test("a script re-entry that reuses the browser-owned window keeps the browser-first close", async () => {
		// keepPipOnDetach models the Chromium quirk: removing the PiP video
		// leaves a stale pictureInPictureElement and fires no leave event.
		const w = createWorld({ host: "youtube.com", keepPipOnDetach: true, videos: [
			{ selectors: [".html5-main-video"], playing: true },
		] });
		w.flushMutations();
		await w.tick(600);
		const a = w.videos[0];
		w.setHidden(true);
		await action(w)();
		assert.equal(w.document.pictureInPictureElement, a, "browser-owned window on A");
		// The site swaps videos on the hidden page: A goes away with no leave,
		// B is attached, and the observer rescans into a script entry on B.
		const b = w.createVideo({ selectors: [".html5-main-video"], playing: true });
		b.requestPictureInPicture = function () {
			w.calls.rPiP[this] = (w.calls.rPiP[this] || 0) + 1;
			// Chromium reuses the open window: B enters, A gets no leave.
			w.document.pictureInPictureElement = this;
			this.dispatch("enterpictureinpicture", { type: "enterpictureinpicture" });
			return Promise.resolve();
		};
		w.swapVideo(b);
		assert.equal(w.document.pictureInPictureElement, a, "stale element with no leave");
		await w.tick(400);
		assert.equal(w.document.pictureInPictureElement, b, "B reuses the window");
		w.setHidden(false);
		await w.tick(0);
		assert.equal(w.calls.exit, 0, "browser-owned window: no racing exit on return");
		await w.tick(1000);
		assert.equal(w.calls.exit, 1, "the browser left it open; the script closes after the wait");
		assert.equal(w.document.pictureInPictureElement, null);
		assert.deepEqual(w.errors, []);
	});
} };
