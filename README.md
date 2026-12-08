<div align="center">
  <h1>Auto Picture-in-Picture</h1>
  <p>Switch tabs and the playing video moves into a floating window. Come back and it returns to the page.</p>

  <p>
    <a href="https://greasyfork.org/zh-CN/scripts/516762-auto-picture-in-picture"><img src="https://img.shields.io/badge/Install-GreasyFork-green.svg" alt="Install on GreasyFork"></a>
    <img src="https://img.shields.io/badge/Chrome%20%7C%20Edge%20%7C%20Brave-%3E%3D120-blue.svg" alt="Chrome, Edge, Brave 120+">
    <a href="https://afdian.com/a/h1789"><img src="https://img.shields.io/badge/Support-Afdian-blue.svg" alt="Support on Afdian"></a>
  </p>

  <p><b>Language:</b> English | <a href="README_zh.md">中文</a></p>

![Demo](https://github.com/user-attachments/assets/2a61bb9e-03a9-418f-8db6-073c98e2fcd9)

</div>

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/). In Chrome, Edge and Brave, also turn on Developer Mode on the extensions page; userscripts need it.
2. Install the script from [GreasyFork](https://greasyfork.org/zh-CN/scripts/516762-auto-picture-in-picture).
3. Play a video and switch to another tab.

No browser flags are needed.

## Supported sites

YouTube (including Shorts), YouTube Music, Bilibili, and Bilibili Live.

## Settings

Open the Tampermonkey menu on a supported page:

| Switch | Default | What it does |
| --- | --- | --- |
| Auto PiP (master switch) | ON | Turns automatic PiP on or off. The player's own PiP button still works when it is off. |
| Close PiP on return | ON | Closes the PiP window when you come back to the tab. Turn it off to keep the window open. |
| PiP hotkey (Alt+P) | OFF | Press Alt+P to open or close PiP yourself. Works even with the master switch off. |
| Show PiP diagnostics | - | Shows one line of status to copy into a bug report. |

## Something not working?

- **Minimizing the window only works once after a click.** This is a browser rule, not a bug. Turn on the Alt+P hotkey and, while no PiP window is open, press it before you minimize, or see [the other workarounds](docs/browser-setup.md#minimize-only-works-once-after-a-click).
- **Want the browser's native Auto PiP to help, or using Firefox?** See [browser setup and limitations](docs/browser-setup.md).
- Still stuck? [Open an issue](https://github.com/hong-tm/Auto-Picture-in-Picture/issues).

## Changelog

Current version: **v1.7.0**. See [CHANGELOG.md](CHANGELOG.md) for all releases.

## Support

If the script helps you, you can support it on [Afdian](https://afdian.com/a/h1789).
