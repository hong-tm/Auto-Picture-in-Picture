<div align="center">
  <h1>Auto Picture-in-Picture</h1>
  <p>切换标签页时，正在播放的视频自动进入画中画小窗；回到页面时，视频回到原处。</p>

  <p>
    <a href="https://greasyfork.org/zh-CN/scripts/516762-auto-picture-in-picture"><img src="https://img.shields.io/badge/安装-GreasyFork-green.svg" alt="在 GreasyFork 安装"></a>
    <img src="https://img.shields.io/badge/Chrome%20%7C%20Edge%20%7C%20Brave-%3E%3D120-blue.svg" alt="Chrome、Edge、Brave 120+">
    <a href="https://afdian.com/a/h1789"><img src="https://img.shields.io/badge/支持-爱发电-blue.svg" alt="在爱发电支持"></a>
  </p>

  <p><b>语言：</b> <a href="README.md">English</a> | 中文</p>

![演示](https://github.com/user-attachments/assets/2a61bb9e-03a9-418f-8db6-073c98e2fcd9)

</div>

## 安装

1. 安装 [Tampermonkey](https://www.tampermonkey.net/)。Chrome、Edge、Brave 还需在扩展程序页面打开「开发者模式」，用户脚本依赖它。
2. 从 [GreasyFork](https://greasyfork.org/zh-CN/scripts/516762-auto-picture-in-picture) 安装脚本。
3. 播放一个视频，切到别的标签页。

不需要改任何浏览器 flag。

## 支持的网站

YouTube（含 Shorts）、YouTube Music、哔哩哔哩、哔哩哔哩直播。

## 设置

在支持的页面打开 Tampermonkey 菜单：

| 开关 | 默认 | 作用 |
| --- | --- | --- |
| Auto PiP（总开关） | ON | 开关自动画中画。关闭后，播放器自带的画中画按钮仍可用。 |
| Close PiP on return（返回时关闭） | ON | 回到标签页时关闭画中画窗口。关掉它，窗口会一直开着。 |
| PiP hotkey (Alt+P)（快捷键） | OFF | 按 Alt+P 手动打开或关闭画中画。总开关关闭时也能用。 |
| Show PiP diagnostics（诊断） | - | 显示一行状态，反馈问题时复制给开发者。 |

## 遇到问题？

- **最小化窗口只在点击后生效一次。** 这是浏览器的规则，不是 bug。打开 Alt+P 快捷键，在没有画中画窗口时，最小化前按一下即可；其他办法见[这里](docs/browser-setup_zh.md#最小化只在点击后生效一次)。
- **想让浏览器原生自动画中画一起帮忙，或者在用 Firefox？** 见[浏览器设置与限制](docs/browser-setup_zh.md)。
- 还解决不了？[提交 issue](https://github.com/hong-tm/Auto-Picture-in-Picture/issues)。

## 更新日志

当前版本：**v1.7.0**。全部版本见 [CHANGELOG_zh.md](CHANGELOG_zh.md)。

## 支持项目

如果脚本对你有用，可以在[爱发电](https://afdian.com/a/h1789)支持。
