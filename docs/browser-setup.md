# Browser setup and limitations

**Language:** English | [中文](browser-setup_zh.md)

Back to the [README](../README.md).

The script works with every setting left at its default. Everything on this page is optional: it lets the browser's own Auto PiP help, or explains why a case does not work.

- [Chrome, Edge, Brave](#chrome-edge-brave)
- [Minimize only works once after a click](#minimize-only-works-once-after-a-click)
- [Firefox and Zen](#firefox-and-zen)
- [Known limitations](#known-limitations)
- [References](#references)

## Chrome, Edge, Brave

### Native Auto PiP status

| Browser | Native Auto PiP | Status        | Available in               |
| ------- | --------------- | ------------- | -------------------------- |
| Chrome  | ✅              | On by default | Chrome 134+ (tab switching) |
| Firefox | ✅              | Experimental  | Firefox 130+               |
| Edge    | ❓              | Beta          | Edge 137+ (Chromium-based) |
| Brave   | ❓              | Beta          | Brave 1.63+                |
| Safari  | ❓              | Not available | -                          |

### Let the browser help

1. Allow the site permission:

   ```
   Settings → Privacy and Security → Site Settings → Additional Permissions
   ```

   Turn on "**Automatically enter Picture-in-Picture mode**".

2. In `chrome://flags`, enable:
   - `#video-picture-in-picture-controls-update-2024`
   - `#media-session-enter-picture-in-picture`
   - `#document-picture-in-picture-animate-resize`

`#browser-initiated-automatic-picture-in-picture` (Chrome 137.0.7151.15+) only matters when no `enterpictureinpicture` handler is registered: Chrome then opens PiP itself. While the script's master switch is ON, the script registers that handler and Chrome calls it instead, so you do not need this flag. It takes effect with the master switch OFF or the script disabled.

`#auto-picture-in-picture-on-window-occluded` is a separate flag. It controls automatic PiP when another window fully covers Chrome. If you enable either native path, test the browser behavior with the userscript disabled first.

The script can register the Media Session handler and attempt a request, but it cannot grant Chrome's automatic PiP permission. If Chrome rejects a request with `NotAllowedError`, more retries or calling the handler directly cannot create a user gesture.

## Minimize only works once after a click

A minimized window hides the page with no user gesture on it. A userscript cannot create a gesture, so the script's own request only succeeds within about 5 seconds after your last click or key press in the page. Clicking the minimize button, the taskbar, or an OS shortcut does not count. There are two repeatable ways around this:

1. **Let Chrome trigger it (no click needed).** Set the site permission "Automatically enter Picture-in-Picture mode" to Allow, then enable `#auto-picture-in-picture-on-window-occluded` in `chrome://flags` and restart. When another window fully covers Chrome, it calls the media-session action the script registers and opens PiP without a gesture. Minimize is not covered: Chromium maps a minimized window to a hidden state that its auto PiP helper deliberately leaves alone, so minimize still needs a click within the 5-second window, or path 2. The occlusion flag is experimental, off by default, and available on Windows, macOS, Linux and ChromeOS. The native path needs media that is playing and was audible within the last two seconds in the top frame. Muted videos and iframe players keep the script's click-based path.
2. **Keep the PiP window open.** Turn "Close PiP on return" OFF in the script menu. The window opened by your first click then stays open when you come back, so later minimizes need no new request. You close it yourself when you are done. To open it without the mouse, turn on "PiP hotkey (Alt+P)" and press Alt+P before you minimize: a key press counts as a gesture.

## Firefox and Zen

1. Open `about:settings#experimental` and check "**picture-in-picture auto-open on tab switch**".
2. For manual PiP control, make sure `Settings → General → Browsing → Enable picture-in-picture video controls` is checked.

Zen Browser is based on Firefox; the same `about:settings#experimental` option applies.

## Known limitations

- The script does not control Chrome flags or site permissions.
- Chrome may allow the first PiP request after a click and reject later direct requests after the transient activation expires.
- The official Media Session automatic PiP path works only when Chrome decides the page is eligible and provides its PiP request token. Eligibility includes media that was audible within the last two seconds and lives in the top frame; muted videos and iframe players rely on the script's gesture-based path.
- Window minimization and window occlusion are separate browser states. The script can observe page visibility, but a userscript cannot force Chrome to grant automatic PiP authorization for every minimized-window cycle.

## References

- [Chrome: Automatic picture-in-picture](https://developer.chrome.com/blog/automatic-picture-in-picture)
- [Firefox Nightly: auto-open picture-in-picture](https://blog.nightly.mozilla.org/2024/08/26/streamline-your-screen-time-with-auto-open-picture-in-picture-and-more-these-weeks-in-firefox-issue-166/)
- [W3C Picture-in-Picture specification](https://w3c.github.io/picture-in-picture)
- [Firefox Picture-in-Picture user guide](https://support.mozilla.org/en-US/kb/about-picture-picture-firefox)
