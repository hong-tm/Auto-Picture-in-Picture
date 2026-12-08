# Changelog

**Language:** English | [中文](CHANGELOG_zh.md)

User-visible changes per release. Back to the [README](README.md).

### v1.7.0

- New opt-in hotkey: turn on "PiP hotkey (Alt+P)" in the script menu, then press Alt+P to open or close PiP for the page's video. It is off by default. It works with the master switch off, is ignored while you type in a text field, and only the top page listens (an embedded player or a chat frame does not). Closing PiP with the hotkey keeps the next tab switch from reopening it until you return to the page. For about 1 second after you return, the hotkey leaves a window the browser may be closing alone.
- A PiP window you closed (with the hotkey, or by hand while the page is hidden) now also stays closed when Chrome's native auto PiP fires again, until you return to the page. This needs Chrome 142 or later, which tells the script why PiP was requested; older versions keep the previous behavior. The PiP button in the browser's media controls still opens it.
- New "Show PiP diagnostics" menu command. It shows the script version, browser family, PiP and Media Session support, your settings, whether a video was found, a few internal state flags, the result of the last PiP attempt (for example `auto rejected (NotAllowedError)`), and why the latest automatic entry was skipped. Copy the text into a bug report. It contains no page address or title.
- A PiP window that opens while the tab is hidden, whoever requested it, now gets the same browser-first close on return: Chrome closes it itself, and the script only closes it if Chrome leaves it open after about 1 second (and only when "Close PiP on return" is on). Before, a window the script opened right after a click or key press was closed at once on return, which could race Chrome's own close and leave a black "playing in picture-in-picture" placeholder (seen on YouTube Music).

### v1.6.1

- A PiP request from the browser (native auto PiP, or the PiP button in the browser's media controls) is no longer dropped when it arrives while another request is still in flight: it runs right after that request settles, whether it ends in a guard exit, a rejection, or success. This includes a request queued behind a browser request that fails, and mostly affected Edge and Brave, and pages where the video was still being located. A window the script opened in the same hidden cycle as a browser action is still treated as browser-involved on return: the script waits out the browser's own close instead of racing it, and only closes the window itself if the browser leaves it open (a race could hang PiP with no way back to the page).
- Turning the master switch off in one tab now also stops native auto PiP in tabs that were already open. Their Media Session handler checks the setting when it is called. The PiP button in the browser's media controls still works.
- The script menu is registered once per page. Frames inside a page the script already runs in (YouTube live chat, for example) no longer add duplicate commands. An embedded player on another site keeps its menu.
- Menu labels refresh when you return to a tab, so a toggle made in another tab shows the right ON/OFF state.
- While the page is hidden, the script keeps watching for a replaced video element, including a second swap in the same hidden period. A site that swaps the video without a navigation event no longer leaves PiP stuck on the removed video.

### v1.6.0

- New userscript menu: a master switch for automatic PiP and a "Close PiP on return" switch. Settings persist through the script manager's storage (`GM_setValue`), or the site's `localStorage` when that is unavailable. With the master switch off, the script also removes its Media Session PiP handler, so the browser's native Auto PiP no longer opens windows through it; the player's own PiP button still works.
- Cooperation with Chrome's native Auto PiP: a PiP window the script did not request while the page is hidden (native Auto PiP, media controls, or the site's own player) is left to the browser, which closes it when the page returns; the script no longer races it with its own exit. If the browser leaves it open, the script closes it about 1 second after the page returns. A PiP you opened yourself on a visible page still closes on return by default — the new menu switch can turn that off.
- A gestureless `NotAllowedError` on a hidden page is expected on stock Chrome and is no longer logged as an error; the next hide attempts again. The retry loop that only ran on browsers without `mediaSession` (none shipped today) was removed.
- New sites: Bilibili live rooms (`live.bilibili.com`, selectors verified on real rooms) and YouTube Music (`music.youtube.com`).
- The video observer ignores mutations that cannot have added a video, so chat iframes and busy pages no longer trigger discovery scans.
- YouTube Shorts discovery uses the current `#shorts-player video` selector; the stale `ytd-reel-video-renderer[is-active]` selector (no longer present on the live site) was removed.

### v1.5.4

- After leaving YouTube Shorts for a normal video, auto PiP uses the watch player again. YouTube keeps the paused Shorts video in the page, and the script used to pick it.
- The script no longer replaces the site's Media Session metadata or clears its play, pause and seek handlers. OS media controls keep the video title, channel and thumbnail.
- PiP event listeners move to the current video after PiP closes, so a video found while PiP was open cannot block later automatic entries.
- On Bilibili, the navigation watch uses the Navigation API, so route changes inside the page are seen from the userscript sandbox without patching the page's `history`. Browsers without this API (Firefox before 147, for example) fall back to `popstate` and the DOM observer.
- A replacement video that starts playing after the script finds it now enters PiP while the page is hidden. The same applies when the page is hidden during buffering.
- When a site removes the video that is in PiP, PiP moves to the new video. Chromium keeps the removed element as the PiP element without an event, which used to block the new entry.
- Window focus changes no longer close PiP that you opened yourself on a visible page. Only page visibility now starts or closes automatic PiP.
- If you close PiP while the page is hidden, it stays closed for later videos until you return to the page.
- Browsers without the PiP API no longer log errors and retry on every tab switch. The retry budget resets after a failed entry. The script no longer fails when `document.documentElement` does not exist yet at `document-start`.

### v1.5.3

- Leave return-to-page closure to the browser for PiP requested through its Media Session action, avoiding a competing script exit. Script-triggered PiP still closes on return. The distinction uses the actual request source, not browser version or flags.

### v1.5.2

- Returning to a visible page exits PiP even before window focus returns. Pending PiP requests that finish after the return are also closed.
- YouTube Shorts selects the current player instead of a cached video from an earlier Short. Navigating while PiP is open preserves its leave listener so closing PiP does not block later requests.

### v1.5.1

- Visible pages no longer enter PiP on window blur, avoiding unwanted popups when using a second monitor. Automatic requests follow page visibility; app switches that keep the page visible do not trigger them.
- A rejected PiP request no longer marks PiP as active or blocks later requests. The real browser error is reported. Chromium may require user activation or a browser-provided automatic PiP action; registering Media Session does not bypass this requirement.
- Trigger timing is tighter: a request with active user activation starts immediately, return-to-page exit is not delayed by the old debounce, pending requests are coalesced, and stale hidden requests are cancelled when playback stops or the page becomes visible.

### v1.5.0

- Switching to another window now enters PiP, not only switching tabs. The active state combines tab visibility with window focus (a new `window` `blur`/`focus` listener alongside `visibilitychange`), so a window switch during playback triggers auto PiP the same way a tab switch does. Fixes issue #4.
- Cleanup now runs on `pagehide` when the page leaves normally and is skipped for bfcache entries, so returning to a cached page keeps the controller active.

### v1.4.1

- PiP enter and leave events are now tracked on the video element instead of the document. That matches the API spec and keeps state tracking correct on engines that do not bubble these events.
- Switching videos inside Bilibili keeps auto PiP working. The script watches the site's in-page navigation, locks the new video, and re-enters PiP when the tab is hidden.
- The DOM observer stops once a video is locked, so the script does less work while a video plays.
- Removed dead code and the call to `mediaSession.setAutoplayPolicy`, an API no browser ships.
- The regression suite runs with `node test/run.js`.
