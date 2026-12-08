// ==UserScript==
// @name         Auto Picture-in-Picture
// @namespace    http://tampermonkey.net/
// @version      1.7.0
// @description  Automatically enables picture-in-picture mode for YouTube and Bilibili with improved Edge and Brave support
// @author       hong-tm
// @license      MIT
// @icon         https://raw.githubusercontent.com/hong-tm/blog-image/main/picture-in-picture.svg
// @match        https://www.youtube.com/*
// @match        https://music.youtube.com/*
// @match        https://www.bilibili.com/*
// @match        https://live.bilibili.com/*
// @grant        GM_log
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        GM_getValue
// @grant        GM_setValue
// @run-at       document-start
// @downloadURL https://update.greasyfork.org/scripts/516762/Auto%20Picture-in-Picture.user.js
// @updateURL https://update.greasyfork.org/scripts/516762/Auto%20Picture-in-Picture.meta.js
// ==/UserScript==

(function () {
	"use strict";

	const DEBUG = false;

	class Logger {
		static #queue = [];
		static #batchTimeout = null;
		static #BATCH_DELAY = 100;

		static #processBatch() {
			if (this.#queue.length === 0) return;
			const messages = this.#queue.splice(0);
			if (DEBUG) {
				console.log("[PiP Debug]", ...messages);
				try {
					GM_log(...messages);
				} catch (e) {}
			}
		}

		static log(...args) {
			if (!DEBUG) return;
			this.#queue.push(...args);
			if (!this.#batchTimeout) {
				this.#batchTimeout = setTimeout(() => {
					this.#batchTimeout = null;
					this.#processBatch();
				}, this.#BATCH_DELAY);
			}
		}

		static error(...args) {
			console.error("[PiP Error]", ...args);
			try {
				GM_log("ERROR:", ...args);
			} catch (e) {}
		}
	}

	class Settings {
		static #KEY = "settings";
		static #STORAGE_KEY = "auto-pip-settings";

		// Read storage on every access: another tab may have changed it.
		static #load() {
			const values = { enabled: true, closeOnReturn: true, hotkey: false };
			try {
				const raw =
					typeof GM_getValue === "function"
						? GM_getValue(this.#KEY)
						: localStorage.getItem(this.#STORAGE_KEY);
				if (raw) Object.assign(values, JSON.parse(raw));
			} catch (e) {}
			return values;
		}

		static #save(values) {
			try {
				const raw = JSON.stringify(values);
				if (typeof GM_setValue === "function") GM_setValue(this.#KEY, raw);
				else localStorage.setItem(this.#STORAGE_KEY, raw);
			} catch (e) {}
		}

		static get enabled() {
			return this.#load().enabled;
		}

		static get closeOnReturn() {
			return this.#load().closeOnReturn;
		}

		static get hotkey() {
			return this.#load().hotkey;
		}

		static toggle(name) {
			const values = this.#load();
			values[name] = !values[name];
			this.#save(values);
		}
	}

	class Menu {
		static #ids = [];
		static #registeredOnce = false;
		static #onToggle = null;
		static #onDiagnostics = null;
		static #state = "";

		// A frame inside a page this script already runs in (YouTube live
		// chat) would list every command twice. An embedded player on another
		// site has a cross-origin top, which throws here, and keeps its menu.
		static #inMatchedPage() {
			try {
				return window.top !== window.self && !!window.top.location.hostname;
			} catch (e) {
				return false;
			}
		}

		static setup(onToggle = this.#onToggle, onDiagnostics = this.#onDiagnostics) {
			this.#onToggle = onToggle;
			this.#onDiagnostics = onDiagnostics;
			if (typeof GM_registerMenuCommand !== "function") return;
			if (this.#inMatchedPage()) return;
			const canUpdate = typeof GM_unregisterMenuCommand === "function";
			if (this.#registeredOnce && !canUpdate) return;
			// Called again on every return to the page: another tab may have
			// toggled a setting. Re-register only when a label would change.
			const state = `${Settings.enabled}|${Settings.closeOnReturn}|${Settings.hotkey}`;
			if (this.#registeredOnce && state === this.#state) return;
			this.#state = state;
			if (canUpdate) {
				for (const id of this.#ids) {
					try {
						GM_unregisterMenuCommand(id);
					} catch (e) {}
				}
			}
			this.#ids = [
				GM_registerMenuCommand(
					`Auto PiP: ${Settings.enabled ? "ON" : "OFF"}`,
					() => {
						Settings.toggle("enabled");
						this.#onToggle?.();
						this.setup();
					}
				),
				GM_registerMenuCommand(
					`Close PiP on return: ${
						Settings.closeOnReturn ? "ON" : "OFF"
					}`,
					() => {
						Settings.toggle("closeOnReturn");
						this.setup();
					}
				),
				GM_registerMenuCommand(
					`PiP hotkey (Alt+P): ${Settings.hotkey ? "ON" : "OFF"}`,
					() => {
						Settings.toggle("hotkey");
						this.setup();
					}
				),
				GM_registerMenuCommand("Show PiP diagnostics", () =>
					this.#onDiagnostics?.()
				),
			];
			this.#registeredOnce = true;
		}
	}

	class BrowserDetector {
		static #browserInfo = null;

		static #initBrowserInfo() {
			if (this.#browserInfo) return;
			const ua = navigator.userAgent;
			this.#browserInfo = {
				isEdge: ua.includes("Edg/"),
				isBrave:
					window.navigator.brave?.isBrave ||
					ua.includes("Brave") ||
					document.documentElement.dataset.browserType === "brave",
			};
			this.#browserInfo.isChrome =
				ua.includes("Chrome") &&
				!this.#browserInfo.isEdge &&
				!this.#browserInfo.isBrave;
			this.#browserInfo.isChromiumBased =
				this.#browserInfo.isChrome ||
				this.#browserInfo.isEdge ||
				this.#browserInfo.isBrave;
		}

		static get isEdge() {
			this.#initBrowserInfo();
			return this.#browserInfo.isEdge;
		}

		static get isBrave() {
			this.#initBrowserInfo();
			return this.#browserInfo.isBrave;
		}

		static get isChromiumBased() {
			this.#initBrowserInfo();
			return this.#browserInfo.isChromiumBased;
		}
	}

	class VideoController {
		#userDismissed = false;
		#entryPending = false;
		#browserQueued = false;
		#resume = 0;
		#returnedAt = -Infinity;
		#hiddenTimer = null;
		#browserPiP = false;
		#lastVideoElement = null;
		#pipEventVideo = null;
		#lastAttempt = null;
		#lastSkip = null;
		#videoObserver = null;
		#observerActive = false;
		#videoDiscovery = null;
		#eventListeners = new Set();
		#debounceTimers = new Map();

		static VIDEO_SELECTORS = {
			"youtube.com": [
				"#movie_player video",
				".html5-main-video",
				"video.video-stream",
			],
			// Key order matters: "live.bilibili.com" must be checked before
			// "bilibili.com", which hostname.includes() would also match.
			"live.bilibili.com": [
				"#live-player video",
				".live-player-ctnr video",
				"video",
			],
			"bilibili.com": [
				".bilibili-player-video video",
				"#bilibili-player video",
				"video",
			],
		};

		constructor() {
			this.#setupVideoObserver();
		}

		#debounce(fn, delay) {
			return (...args) => {
				const key = fn.toString();
				if (this.#debounceTimers.has(key)) {
					clearTimeout(this.#debounceTimers.get(key));
				}
				this.#debounceTimers.set(
					key,
					setTimeout(() => {
						this.#debounceTimers.delete(key);
						fn.apply(this, args);
					}, delay)
				);
			};
		}

		#setupVideoObserver() {
			const rescan = this.#debounce(() => {
				if (!this.#lastVideoElement?.isConnected) {
					this.getVideoElement().then((video) => {
						if (video && document.hidden && this.isVideoPlaying(video)) {
							this.enablePiP(true);
						}
					});
				}
			}, 200);
			this.#videoObserver = new MutationObserver((mutations) => {
				if (this.#lastVideoElement?.isConnected) return;
				// While hunting for a first video, ignore mutations that cannot
				// have added one; busy pages and chat iframes mutate constantly.
				// Once a locked video was lost, any change is a reason to look.
				if (
					this.#lastVideoElement ||
					mutations.some((m) =>
						[...m.addedNodes].some(
							(n) =>
								n.nodeType === 1 &&
								(n.tagName === "VIDEO" ||
									!!n.querySelector?.("video"))
						)
					)
				) {
					rescan();
				}
			});

			// `document` exists at document-start; documentElement may not yet.
			this.#videoObserver.observe(document, {
				childList: true,
				subtree: true,
			});
			this.#observerActive = true;
		}

		#setVideoObserverActive(active) {
			if (active) {
				if (!this.#observerActive && this.#videoObserver) {
					this.#videoObserver.observe(document, {
						childList: true,
						subtree: true,
					});
					this.#observerActive = true;
				}
			} else if (this.#observerActive) {
				this.#videoObserver?.disconnect();
				this.#observerActive = false;
			}
		}

		#syncPipListeners() {
			if (document.pictureInPictureElement?.isConnected || this.#pipEventVideo === this.#lastVideoElement) return;

			if (this.#pipEventVideo) {
				this.#pipEventVideo.removeEventListener(
					"enterpictureinpicture",
					this.#onEnterPiP
				);
				this.#pipEventVideo.removeEventListener(
					"leavepictureinpicture",
					this.#onLeavePiP
				);
				this.#pipEventVideo.removeEventListener("playing", this.#onVideoPlaying);
			}

			if (this.#lastVideoElement?.isConnected) {
				this.#lastVideoElement.addEventListener(
					"enterpictureinpicture",
					this.#onEnterPiP
				);
				this.#lastVideoElement.addEventListener(
					"leavepictureinpicture",
					this.#onLeavePiP
				);
				this.#lastVideoElement.addEventListener("playing", this.#onVideoPlaying);
				this.#pipEventVideo = this.#lastVideoElement;
			} else {
				this.#pipEventVideo = null;
			}
		}

		#installBilibiliNavigationWatch(addListener) {
			// The router runs in the page's main world. Navigation API events reach
			// every world, and patching page history breaks routing on Firefox, where
			// the page may not call a sandbox function.
			const rescan = () => this.#scheduleBiliRescan();
			if (window.navigation) addListener(window.navigation, "currententrychange", rescan);
			addListener(window, "popstate", rescan);
		}

		#scheduleBiliRescan() {
			this.#debounce(() => this.#rescanAfterNavigation(), 300)();
		}

		async #rescanAfterNavigation() {
			this.#setVideoObserverActive(true);
			if (this.#lastVideoElement?.isConnected) return;

			this.#lastVideoElement = null;
			const video = await this.getVideoElement();
			if (video && document.hidden && this.isVideoPlaying(video)) {
				this.enablePiP(true);
			}
		}

		async getVideoElement(retryCount = 0, maxRetries = 5) {
			if (this.#lastVideoElement?.isConnected && !this.#shorts()) {
				return this.#lastVideoElement;
			}
			if (this.#videoDiscovery) return this.#videoDiscovery;

			const discovery = this.#findVideoElement(retryCount, maxRetries);
			this.#videoDiscovery = discovery;
			try {
				return await discovery;
			} finally {
				if (this.#videoDiscovery === discovery) this.#videoDiscovery = null;
			}
		}

		#shorts() {
			return location.hostname.includes("youtube.com") && location.pathname.startsWith("/shorts/");
		}

		#siteSelectors() {
			const domain = Object.keys(VideoController.VIDEO_SELECTORS).find((d) =>
				window.location.hostname.includes(d)
			);
			if (!domain) return null;
			return this.#shorts()
				? ["#shorts-player video"]
				: VideoController.VIDEO_SELECTORS[domain];
		}

		// One synchronous selector pass. Locks the first match.
		#queryVideo() {
			for (const selector of this.#siteSelectors() || []) {
				const video = document.querySelector(selector);
				if (video) {
					this.#lastVideoElement = video;
					// While hidden the observer must stay connected: the site may
					// swap the video again in the same hidden period.
					this.#setVideoObserverActive(document.hidden);
					this.#syncPipListeners();
					return video;
				}
			}
			return null;
		}

		async #findVideoElement(retryCount, maxRetries) {
			if (!this.#siteSelectors()) {
				return null;
			}

			const video = this.#queryVideo();

			if (!video && retryCount < maxRetries) {
				Logger.log(
					`Video element not found, retrying... (${
						retryCount + 1
					}/${maxRetries})`
				);
				await new Promise((resolve) =>
					setTimeout(resolve, Math.min(200 * (retryCount + 1), 1000))
				);
				return this.#findVideoElement(retryCount + 1, maxRetries);
			}

			Logger.log(
				video
					? "Video element found!"
					: "Failed to find video element after retries."
			);
			if (!video) {
				this.#setVideoObserverActive(true);
			}
			return video;
		}

		isVideoPlaying(video) {
			if (!video) return false;
			return (
				!video.paused &&
				!video.ended &&
				video.readyState > 2 &&
				video.currentTime > 0
			);
		}

		// attempt, when given, receives the name of the error that refused entry.
		async requestPictureInPicture(video, attempt = null) {
			if (!video) return false;
			if (!document.pictureInPictureEnabled && !video.webkitSetPresentationMode) return false;

			try {
				// Handle browser-specific cases
				if (BrowserDetector.isBrave || BrowserDetector.isEdge) {
					video.focus();
					await new Promise((resolve) => setTimeout(resolve, 200));
					if (video.paused) {
						await video.play().catch(() => {});
					}
				}

				// Try to enter PiP mode
				if (document.pictureInPictureEnabled) {
					try {
						await video.requestPictureInPicture();
						Logger.log("PiP activated successfully!");
						return true;
					} catch (e) {
						// A hidden page without a fresh user gesture gets
						// NotAllowedError here; Chrome's native auto PiP path
						// covers that case. Retrying cannot create a gesture.
						Logger.log("PiP request rejected:", e.name);
						if (attempt) attempt.error = e.name;
						return false;
					}
				} else if (video.webkitSetPresentationMode) {
					await video.webkitSetPresentationMode("picture-in-picture");
					Logger.log("Safari PiP activated successfully!");
					return true;
				}
				throw new Error("PiP not supported");
			} catch (error) {
				Logger.error("PiP request failed:", error.message);
				if (attempt) attempt.error = error.name;
				return false;
			}
		}

		async enablePiP(forceEnable = false, browserAction = false) {
			// A browser action on a hidden page means a browser-side close may be
			// in flight on return, whatever request ends up opening the window:
			// ownership follows the action, not the winning request. Own the window
			// now so the return close waits the browser out instead of racing it
			// (a racing exit can hang PiP with no leave event). A leave, or an
			// entry that ends with no PiP element at all, resets the flag; a
			// script entry never downgrades it, because the browser's window may
			// be reused for the new video and the browser still closes that
			// window on return.
			if (browserAction && document.hidden) this.#browserPiP = true;
			// Chromium keeps a removed video as pictureInPictureElement with no leave
			// event, so only a connected element means PiP is really showing the page.
			const source = browserAction ? "browser" : "auto";
			if (document.pictureInPictureElement?.isConnected) return this.#skip(source, "pip-open");
			if (this.#entryPending) {
				// A browser action is the one request that needs no gesture. Do
				// not lose it behind a script request that is about to be rejected.
				if (browserAction) this.#browserQueued = true;
				return this.#skip(source, browserAction ? "queued" : "pending");
			}
			if (this.#userDismissed && !browserAction) return this.#skip(source, "dismissed");
			// The master switch stops automatic entries. Media-control actions
			// are user initiated and stay allowed.
			if (!Settings.enabled && !browserAction) return this.#skip(source, "switch-off");
			const attempt = this.#beginAttempt(source);
			this.#entryPending = true;
			// Preserve browser ownership: the in-flight entry may reuse the
			// browser's still-open window instead of opening a fresh one.
			this.#browserPiP = browserAction || this.#browserPiP;
			const id = this.#resume;
			try {
				const video = this.#lastVideoElement?.isConnected && !this.#shorts()
					? this.#lastVideoElement : await this.getVideoElement();
				// The page came back while the video was looked up.
				if (!browserAction && !document.hidden) return this.#skip(source, "returned");
				if (!video) return this.#record(attempt, "no-video");
				if (!forceEnable && !this.isVideoPlaying(video)) {
					return this.#record(attempt, "not-playing");
				}
				const success = await this.requestPictureInPicture(video, attempt);
				this.#record(attempt, success ? "opened" : attempt.error ? "rejected" : "unsupported");
				if (success && !document.hidden && id !== this.#resume) this.disablePiP();
			} catch (error) {
				Logger.error("Enable PiP error:", error);
			} finally {
				await this.#settleEntry();
			}
		}

		async #settleEntry() {
			this.#entryPending = false;
			if (!document.pictureInPictureElement) this.#browserPiP = false;
			// Run a queued browser action even when this request ended in
			// a guard return: that is the common hidden-page exit. Also
			// re-run behind a failed browser request, or a queued user
			// click would be lost; an open PiP stops the re-run at once.
			if (this.#browserQueued) {
				this.#browserQueued = false;
				if (document.hidden) await this.enablePiP(true, true);
			}
		}

		// The hotkey is an explicit user action: like the browser's PiP button
		// it ignores the master switch and an earlier dismissal.
		async togglePiP() {
			if (document.pictureInPictureElement?.isConnected) {
				// The browser may be closing its own window; never race it. Past
				// the same 1 s grace the return close uses, it is not closing it
				// (close on return off), so the key may close it.
				if (this.#browserPiP && performance.now() - this.#returnedAt < 1000) return;
				// Closed on purpose: the next hide must not reopen it. A return to
				// the page clears this.
				this.#userDismissed = true;
				await document.exitPictureInPicture().catch(() => {});
				return;
			}
			// A request in flight records its own outcome, or none if it is
			// suppressed; this press starts nothing, so it records nothing.
			if (this.#entryPending) return;
			const attempt = this.#beginAttempt("manual");
			const video = this.#lastVideoElement?.isConnected && !this.#shorts()
				? this.#lastVideoElement : this.#queryVideo();
			if (!video) return this.#record(attempt, "no-video");
			if (!document.pictureInPictureEnabled) return this.#record(attempt, "unsupported");
			this.#entryPending = true;
			this.#userDismissed = false;
			try {
				// Transient activation lasts seconds, so the key press still
				// counts here; no retry chain may run before this request.
				await video.requestPictureInPicture();
				this.#record(attempt, "opened");
			} catch (error) {
				attempt.error = error.name;
				this.#record(attempt, "rejected");
			} finally {
				await this.#settleEntry();
			}
		}

		// Snapshot before any await: activation and visibility change later.
		#beginAttempt(source) {
			return {
				source,
				hidden: document.hidden,
				activation: !!navigator.userActivation?.isActive,
				at: Date.now(),
				error: null,
			};
		}

		#record(attempt, outcome) {
			this.#lastAttempt = { ...attempt, outcome };
		}

		// Diagnostics only: why the latest entry did not start. Kept apart from
		// #lastAttempt so a routine skip never hides the last real outcome.
		#skip(source, reason) {
			this.#lastSkip = { source, reason, hidden: document.hidden, at: Date.now() };
		}

		diagnostics() {
			const a = this.#lastAttempt;
			const k = this.#lastSkip;
			const browser = BrowserDetector.isEdge ? "Edge"
				: BrowserDetector.isBrave ? "Brave"
				: BrowserDetector.isChromiumBased ? "Chromium" : "other";
			let version = "unknown";
			try {
				version = GM_info.script.version;
			} catch (e) {}
			return [
				`Auto PiP ${version}`,
				`browser: ${browser}`,
				`PiP API: ${document.pictureInPictureEnabled ? "yes" : "no"}`,
				`Media Session: ${"mediaSession" in navigator ? "yes" : "no"}`,
				`settings: auto=${Settings.enabled} closeOnReturn=${Settings.closeOnReturn} hotkey=${Settings.hotkey}`,
				`top frame: ${window.top === window.self ? "yes" : "no"}`,
				// Read-only: a site navigation may have dropped the cached video.
				`video found: ${this.#lastVideoElement?.isConnected
					|| (this.#siteSelectors() || []).some((s) => document.querySelector(s)) ? "yes" : "no"}`,
				`state: pending=${this.#entryPending} queued=${this.#browserQueued} dismissed=${this.#userDismissed} browserOwned=${this.#browserPiP} pip=${document.pictureInPictureElement ? (document.pictureInPictureElement.isConnected ? "open" : "stale") : "none"}`,
				`last attempt: ${a
					? `${a.source} ${a.outcome}${a.error ? ` (${a.error})` : ""}, hidden=${a.hidden}, activation=${a.activation}, ${Math.round((Date.now() - a.at) / 1000)}s ago`
					: "none"}`,
				`last skip: ${k
					? `${k.source} ${k.reason}, hidden=${k.hidden}, ${Math.round((Date.now() - k.at) / 1000)}s ago`
					: "none"}`,
			];
		}

		showDiagnostics() {
			// One line in both places: a prompt's text field shows one line.
			const text = this.diagnostics().join(" | ");
			console.info("[PiP Diagnostics] " + text);
			try {
				prompt("Auto PiP diagnostics (copy this text):", text);
			} catch (e) {}
		}

		async disablePiP() {
			// With "Close PiP on return" off, closure stays with the user.
			if (!Settings.closeOnReturn || !document.pictureInPictureElement) return;
			if (this.#browserPiP) {
				// The browser normally closes its own auto PiP on return, and a
				// competing exit can hang it. Close only what it leaves open.
				const id = this.#resume;
				await new Promise((resolve) => setTimeout(resolve, 1000));
				// The browser closing it resets #browserPiP, so a PiP opened later
				// on the visible page is not closed here.
				if (document.hidden || id !== this.#resume || !this.#browserPiP ||
					!Settings.closeOnReturn) return;
			}
			if (document.pictureInPictureElement) {
				try {
					await document.exitPictureInPicture();
					Logger.log("PiP mode exited");
				} catch (error) {
					Logger.error("Exit PiP error:", error);
				}
			}
		}

		#onEnterPiP = () => {
			// Any window that opens while the page is hidden gets the browser-first
			// close on return, whoever requested it: Chromium's auto PiP closes a
			// hidden-page window on return too, and an immediate script exit racing
			// that close hangs PiP (real machine 2026-12-09, YouTube Music: a
			// script entry with fresh activation, exit on return never settled).
			if (document.hidden) this.#browserPiP = true;
			Logger.log("Entered PiP mode");
		};

		#onLeavePiP = () => {
			this.#browserPiP = false;
			// A connected video leaving PiP on a hidden page means the user closed it.
			// The site removing the video does not count. On a visible page the
			// flag is already clear unless the hotkey just closed PiP on purpose.
			if (document.hidden) this.#userDismissed = !!this.#pipEventVideo?.isConnected;
			this.#syncPipListeners();
			this.#setVideoObserverActive(true);
			Logger.log("Left PiP mode");
		};

		// A video found while still loading or stalled has no other trigger later.
		#onVideoPlaying = () => {
			if (document.hidden) this.enablePiP(true);
		};

		#onKeyDown = (event) => {
			if (!Settings.hotkey || !event.isTrusted || event.code !== "KeyP" ||
				!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
				event.repeat) return;
			const target = event.composedPath?.()[0] ?? event.target;
			if (target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName)) return;
			event.preventDefault();
			this.togglePiP();
		};

		#onVisibilityChange = () => {
			clearTimeout(this.#hiddenTimer);
			this.#hiddenTimer = null;
			// While hidden nothing else notices the site replacing the video
			// without a navigation event, so watch for the whole hidden period.
			// The callback returns at once while the locked video is connected.
			this.#setVideoObserverActive(document.hidden || !this.#lastVideoElement?.isConnected);
			if (!document.hidden) {
				this.#resume++;
				this.#returnedAt = performance.now();
				this.#userDismissed = false;
				// Another tab may have flipped the master switch. Native auto PiP
				// can fire before visibilitychange, so refresh on return.
				this.setupMediaSession();
				Menu.setup();
				this.disablePiP();
			} else if (navigator.userActivation?.isActive) {
				this.enablePiP();
			} else {
				this.#hiddenTimer = setTimeout(() => {
					this.#hiddenTimer = null;
					this.enablePiP();
				}, BrowserDetector.isChromiumBased ? 300 : 100);
			}
		};

		setupMediaSession() {
			if ("mediaSession" in navigator) {
				try {
					// Native auto PiP fires this action too, so the master switch
					// off removes it and leaves PiP to the browser and the player.
					navigator.mediaSession.setActionHandler(
						"enterpictureinpicture",
						Settings.enabled
							? async (details) => {
								Logger.log("Media session enterpictureinpicture action");
								// Another tab may have turned the switch off since this
								// handler was registered. Only an explicit click on the
								// browser's PiP button still passes.
								if (!Settings.enabled &&
									details?.enterPictureInPictureReason !== "useraction") {
									this.setupMediaSession();
									return;
								}
								// PiP the user closed stays closed for automatic entries
								// too. Older Chromium sends no reason; keep it allowed.
								const reason = details?.enterPictureInPictureReason;
								if (this.#userDismissed && reason && reason !== "useraction") {
									return this.#skip("browser", "dismissed");
								}
								await this.enablePiP(true, true);
							}
							: null
					);
					Logger.log("Media session enterpictureinpicture handler registered");
				} catch (error) {
					Logger.log("Some media session features not supported");
				}
			}
		}

		#addEventListeners() {
			const addListener = (
				target,
				event,
				handler,
				options = { passive: true }
			) => {
				target.addEventListener(event, handler, options);
				this.#eventListeners.add({ target, event, handler, options });
			};

			addListener(document, "visibilitychange", this.#onVisibilityChange);
			// Frames would handle one key press twice (YouTube live chat) or
			// act inside another site's page (embedded players).
			if (window.top === window.self) {
				addListener(window, "keydown", this.#onKeyDown, { capture: true });
			}

			if (window.location.hostname.includes("bilibili.com")) {
				this.#installBilibiliNavigationWatch(addListener);
			} else if (window.location.hostname.includes("youtube.com")) {
				addListener(
					window,
					"yt-navigate-finish",
					this.#debounce(async () => {
						// YouTube keeps the Shorts player connected after leaving Shorts.
						this.#lastVideoElement = null;
						if (document.hidden) {
							this.#setVideoObserverActive(true);
							const video = await this.getVideoElement();
							if (video && this.isVideoPlaying(video)) {
								await this.enablePiP();
							}
						}
					}, 1000)
				);
			}
		}

		cleanup() {
			clearTimeout(this.#hiddenTimer);
			this.#hiddenTimer = null;
			this.#eventListeners.forEach(({ target, event, handler, options }) => {
				target.removeEventListener(event, handler, options);
			});
			this.#eventListeners.clear();

			if (this.#pipEventVideo) {
				this.#pipEventVideo.removeEventListener(
					"enterpictureinpicture",
					this.#onEnterPiP
				);
				this.#pipEventVideo.removeEventListener(
					"leavepictureinpicture",
					this.#onLeavePiP
				);
				this.#pipEventVideo.removeEventListener("playing", this.#onVideoPlaying);
				this.#pipEventVideo = null;
			}

			if (this.#videoObserver) {
				this.#videoObserver.disconnect();
				this.#videoObserver = null;
			}
			this.#observerActive = false;

			this.#debounceTimers.forEach((timer) => clearTimeout(timer));
			this.#debounceTimers.clear();
		}

		initialize() {
			Logger.log("Initializing PiP controller...");
			this.#addEventListeners();
			this.setupMediaSession();
			Menu.setup(
				() => this.setupMediaSession(),
				() => this.showDiagnostics()
			);

			// Force immediate visibility check and PiP attempt
			setTimeout(() => {
				if (document.hidden) {
					this.getVideoElement().then((video) => {
						if (video && this.isVideoPlaying(video)) {
							this.enablePiP(true);
						}
					});
				}
			}, 500);

			Logger.log("Initialization complete");
		}
	}

	// Initialize the controller
	const pipController = new VideoController();
	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", () =>
			pipController.initialize()
		);
	} else {
		pipController.initialize();
	}

	// Cleanup after a real page leave, but keep the controller for bfcache.
	window.addEventListener(
		"pagehide",
		(event) => {
			if (!event.persisted) pipController.cleanup();
		},
		{ passive: true }
	);
})();
