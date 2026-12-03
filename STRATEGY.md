# Auto-Picture-in-Picture Strategy

## Vision

<!-- vision: author-approved 2026-12-04 -->

`Auto-Picture-in-Picture` exists so that a playing video moves into a floating window when its tab is hidden, and comes back cleanly when the viewer returns.
It serves people who watch YouTube, YouTube Music and Bilibili in a Chromium browser and install one userscript from GreasyFork.
It owns exactly one thing: the enter-and-return Picture-in-Picture lifecycle for hidden tabs on the sites it matches.

### Coming back always works

Returning to the tab restores the original video; a stuck, black or swallowed PiP window is worse than no PiP at all.
The browser gets the first chance to close a PiP window it opened; the script closes one only as a fallback after a recheck.
A PiP window the viewer closed while the tab was hidden stays closed.
A visible page never opens PiP on its own; no surprise windows on a second monitor.

### Native first, fallback always

The script cooperates with the browser's native Auto PiP and only adds to it.
Its own fallback path stays on for viewers who never touch a browser flag.
When the platform forbids something, such as a user gesture while minimized, the README says so and the script does not fake it.
A gesture the viewer gives on purpose, such as an opt-in hotkey, is welcome: it is off by default, and using it never changes how automatic PiP behaves afterwards.

### One file, no build

`pip.js` is the product: one file, zero dependencies, no bundler, and its header is the GreasyFork publishing contract.
Idle cost stays near zero: no polling loops, no dormant subsystems, no heavy diagnostics in the shipped path.
The script does not patch page globals such as `history`.

### Proven on a real browser

A green offline suite is not proof; a release needs the owner's own Tampermonkey use for several days before the PR.
A fix targets the root cause and comes with a test that fails before it.
Headless live checks are a signal, not the release gate, because they cannot reproduce real gestures or minimizing.
The English and Chinese READMEs change together.

### Scope

It is not a PiP tool for every site: support is per site, because every matched site is a place where returning can break.
A new site is added only when someone asks for it, and only after its selectors pass on the real page.
It is not Document PiP, a browser extension, or a video player.
Chromium browsers are the supported target; Firefox, Zen and Safari are best effort and documented as such.
New behaviour arrives off by default when it can change what existing users see.

A change aligns when it makes entering or returning more reliable, cooperates better with native Auto PiP, documents a real platform limit, or makes `pip.js` smaller.
A change should be resisted when it adds a build step or dependency, removes the fallback path, opens PiP automatically on a visible page, patches page globals, or ships without real-browser use.

## Direction

<!-- direction: author-approved 2026-12-04 -->

1. Minimized playback through an opt-in hotkey (2026-12): this is the most repeated ask (2026-11-06 to 11-11).
   A hotkey pressed in the page is the user gesture that lets PiP open before the window is minimized.
   It ships only after the bug where automatic PiP stops working after the hotkey is used (owner test, 2026-11-23) is fixed, and after the owner has run it on his own machine for several days.
2. Return reliability on Edge and Brave (2026-12): the exit race took three releases to fix; keep it fixed as browsers change.
3. Live checks in CI as an early warning for site drift, without blocking releases.
