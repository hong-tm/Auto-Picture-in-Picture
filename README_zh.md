<!-- AUTO PICTURE-IN-PICTURE -->
<div align="center">
  <h1>自动画中画</h1>
  <p>为 YouTube 和哔哩哔哩提供流畅的画中画体验</p>
  
  <p>
    <a href="https://greasyfork.org/zh-CN/scripts/516762-auto-picture-in-picture"><img src="https://img.shields.io/badge/安装-GreasyFork-green.svg" alt="在GreasyFork安装"></a>
    <img src="https://img.shields.io/badge/Chrome-支持-success.svg" alt="Chrome">
    <img src="https://img.shields.io/badge/Brave-支持-success.svg" alt="Brave">
    <img src="https://img.shields.io/badge/Edge-支持-success.svg" alt="Edge">
    <img src="https://img.shields.io/badge/Chrome-%3E%3D137-blue.svg" alt="Chrome版本">
    <a href="https://afdian.com/a/h1789"><img src="https://img.shields.io/badge/支持-爱发电-blue.svg" alt="在爱发电支持"></a>
  </p>

  <p>
    <b>语言:</b> 
    <a href="README.md">English</a> | 
    <a href="README_zh.md">中文</a>
  </p>

![演示](https://github.com/user-attachments/assets/2a61bb9e-03a9-418f-8db6-073c98e2fcd9)

</div>

## 目录

- [目录](#目录)
- [概述](#概述)
- [主要功能](#主要功能)
- [浏览器兼容性](#浏览器兼容性)
- [浏览器设置](#浏览器设置)
  - [Chrome/Brave/Edge 设置](#chromebraveedge-设置)
  - [Firefox 设置](#firefox-设置)
  - [启用开发者模式](#启用开发者模式)
- [界面示例](#界面示例)
  - [画中画界面 (Chrome 更新后的控件)](#画中画界面-chrome-更新后的控件)
- [技术实现](#技术实现)
- [项目统计](#项目统计)
- [资源链接](#资源链接)
- [已知限制](#已知限制)
- [支持项目](#支持项目)

## 概述

这是一个高级用户脚本，可自动为 YouTube、YouTube Music、哔哩哔哩和哔哩哔哩直播的视频触发画中画 (PiP) 模式。该脚本在多种浏览器中提供流畅的视频观看体验，通过额外功能和更广泛的兼容性增强了原生画中画功能。

> **注意**：现在许多浏览器在测试/实验模式中提供了原生自动画中画功能。

## 更新日志

### v1.7.0

- 新增可选快捷键：在脚本菜单打开"PiP hotkey (Alt+P)"后，按 Alt+P 为页面视频打开或关闭画中画。默认关闭。总开关关闭时也能用；在文本框里打字时不响应；只有顶层页面监听（嵌入的播放器、聊天框架不监听）。用快捷键关掉画中画后，下一次切走标签页不会再自动打开，直到你回到页面。浏览器自己打开的画中画窗口，快捷键不去动它。
- 你关掉的画中画（用快捷键，或页面隐藏时手动关闭），在回到页面之前，Chrome 原生自动 PiP 再次触发也不会重开。需要 Chrome 142 及以上（浏览器会告诉脚本这次为何请求 PiP），更早的版本保持原行为。浏览器媒体控制里的画中画按钮仍可打开。
- 新增"Show PiP diagnostics"菜单命令：显示脚本版本、浏览器类型、PiP 与 Media Session 支持情况、当前设置、是否找到视频，以及最近一次画中画尝试的结果（例如 `auto rejected (NotAllowedError)`）。反馈问题时复制这段文字即可，里面不含页面地址或标题。

### v1.6.1

- 浏览器发来的 PiP 请求（原生自动 PiP，或浏览器媒体控制里的画中画按钮）如果在另一个请求还没结束时到达，不再被丢弃：无论那个请求以守卫退出、被拒绝还是成功收尾，浏览器的请求都会紧接着执行；排在失败的浏览器请求后面的用户点击也不会再丢。主要影响 Edge 和 Brave，以及脚本还在查找视频的页面。同一隐藏周期内由脚本开、但伴随过浏览器动作的窗口，返回时按浏览器介入过的窗口处理：脚本先等浏览器自己关，它不关我们再关，不再与它竞争（那次竞争可能把 PiP 挂死、无法回到页面）。
- 在一个标签页关闭总开关后，已经打开的其他标签页也不再触发原生自动 PiP：它们的 Media Session 回调在被调用时会检查设置。浏览器媒体控制里的画中画按钮仍然可用。
- 脚本菜单每个页面只注册一次。脚本已在运行的页面里的子框架（例如 YouTube 直播聊天）不再添加重复命令；嵌在其他网站里的播放器保留菜单。
- 返回标签页时刷新菜单文字，在别的标签页切换的开关会显示正确的 ON/OFF。
- 页面隐藏期间，脚本持续留意 video 元素是否被替换，包括同一隐藏期内的第二次替换。网站不经导航事件就换掉视频时，PiP 不再停在已移除的视频上。

### v1.6.0

- 新增用户脚本菜单：自动画中画总开关，以及"返回页面时关闭 PiP"开关。设置通过脚本管理器的存储（`GM_setValue`）持久化，不可用时退回站点 `localStorage`。总开关关闭时，脚本同时注销自己的 Media Session 画中画回调，浏览器原生自动 PiP 不会再经脚本弹窗；播放器自带的画中画按钮不受影响。
- 与 Chrome 原生自动 PiP 配合：页面隐藏期间不是由脚本请求打开的 PiP 窗口（原生自动 PiP、媒体控制或网站自己的播放器），交还给浏览器在返回页面时关闭，脚本不再用自己的退出请求竞争。浏览器没有关闭时，脚本在返回页面约 1 秒后自行关闭。你在可见页面自己打开的 PiP 默认仍在返回时关闭，可用新菜单开关关闭这一行为。
- 无手势时隐藏页面的 `NotAllowedError` 是原生 Chrome 上的预期结果，不再记为错误；下次隐藏会再次尝试。移除了只在无 `mediaSession` 浏览器上才会执行的重试循环（如今所有浏览器都有该 API）。
- 新增站点：哔哩哔哩直播间（`live.bilibili.com`，选择器已在真实房间验证）和 YouTube Music（`music.youtube.com`）。
- DOM 监听忽略不可能新增视频的变动，聊天 iframe 和繁忙页面不再触发发现扫描。
- YouTube Shorts 发现改用当前的 `#shorts-player video` 选择器，移除线上已不存在的 `ytd-reel-video-renderer[is-active]`。

### v1.5.4

- 从 YouTube Shorts 切到普通视频后，自动画中画重新使用正片播放器。YouTube 会把暂停的 Shorts 视频留在页面里，旧版脚本会选中它。
- 脚本不再覆盖网站的 Media Session 信息，也不再清空网站的播放、暂停和快进快退处理。系统媒体控制里保留视频标题、频道和封面。
- 画中画关闭后，事件监听会转到当前视频，避免画中画期间找到的新视频阻塞之后的自动进入。
- B 站的跳转监听改用 Navigation API，用户脚本在沙箱里也能看到页面内部的换页，不再改动页面的 `history`。没有这个 API 的浏览器（例如 Firefox 147 之前的版本）退回 `popstate` 和 DOM 监听。
- 脚本找到新视频时它还没开始播放的情况，现在等到开始播放后也会在页面隐藏时进入画中画。隐藏页面时正在缓冲的视频同样如此。
- 网站移除正在画中画的视频后，画中画会转到新视频。Chromium 会保留被移除的元素且不发事件，这曾经挡住新视频进入。
- 窗口焦点变化不再关闭你在可见页面上手动打开的画中画。现在只有页面可见性会触发或关闭自动画中画。
- 页面隐藏时你手动关闭画中画后，在回到页面之前，后续视频不会再自动弹出。
- 不支持画中画 API 的浏览器不再在每次切标签页时报错和重试。一次进入失败后重试次数会重置。`document-start` 时 `document.documentElement` 尚不存在也不会让脚本失败。

### v1.5.3

- 由浏览器通过 Media Session 回调触发的画中画，返回页面时交给浏览器关闭，避免脚本重复请求退出。脚本自行触发的画中画仍由脚本关闭。按实际请求来源区分，不根据浏览器版本或 flags 猜测。

### v1.5.2

- 页面恢复可见时即可退出画中画，不再等待窗口焦点恢复。返回后才完成的画中画请求也会自动关闭。
- YouTube Shorts 改为选择当前播放器，避免继续使用上一条视频的缓存。画中画打开期间切换视频会保留退出监听，避免关闭后阻塞下一次请求。

### v1.5.1

- 页面仍可见时，窗口失焦不再触发画中画，避免操作副屏时误弹出。自动请求以页面可见性为准；切应用后页面仍可见的情况不触发。
- PiP 请求被拒绝后，不再误标为成功或阻止后续请求，并输出浏览器原始错误。Chromium 可能要求用户手势或浏览器提供的自动 PiP 动作，注册 Media Session 并不能绕过限制。
- 优化触发时序：仍有用户激活时立即请求，返回页面不再等待旧的防抖延迟，未完成请求会合并，视频暂停或页面恢复可见时会取消过时的隐藏请求。

### v1.5.0

- 切换到另一个窗口时现在也会进入画中画，不再只有切换标签页才触发。脚本把标签页可见性和窗口焦点合并判断（在 `visibilitychange` 之外新增 `window` 的 `blur`/`focus` 监听），播放中切到别的窗口会和切标签页一样自动进入画中画。修复 issue #4。
- 页面正常离开时改用 `pagehide` 清理；进入 bfcache 时跳过清理，返回缓存页面后控制器仍保持活动。

### v1.4.1

- 画中画的进入和离开事件从 document 改挂到视频元素上。这符合 API 规范，在不冒泡这两个事件的引擎上状态跟踪仍然正确。
- 在哔哩哔哩站内切换视频时自动画中画继续生效。脚本监听站内跳转，重新锁定新视频，标签页在后台时自动重新进入画中画。
- 视频锁定后停止 DOM 监听，降低空闲时的 CPU 占用。
- 删除了无用代码，以及调用浏览器并不存在的 `mediaSession.setAutoplayPolicy` 接口的分支。
- 回归测试通过 `node test/run.js` 运行。

## 主要功能

<details open>
<summary><b>自动画中画功能</b></summary>
<br>

| 功能           | 描述                                    |
| -------------- | --------------------------------------- |
| **智能激活**   | 在视频播放时自动进入画中画模式          |
| **菜单开关**   | 总开关、返回关闭、可选 Alt+P 快捷键、诊断 |
| **标签页管理** | 智能处理标签页切换，检测用户交互        |
| **暂停处理**   | 在视频暂停时防止激活画中画              |
| **跨浏览器**   | 在 Chrome、Edge 和 Brave 中提供一致体验 |
| **错误恢复**   | 预期内的拒绝静默处理，不做无谓重试      |

</details>

## 浏览器兼容性

<details open>
<summary><b>原生自动画中画支持状态</b></summary>
<br>

| 浏览器  | 原生自动画中画 | 状态         | 可用版本                                                       |
| ------- | -------------- | ------------ | -------------------------------------------------------------- |
| Chrome  | ✅             | 默认开启     | Chrome 134+（切换标签页）                                    |
| Firefox | ✅             | 实验性功能   | Firefox 130+                                                   |
| Edge    | ❓             | 测试版       | Edge 137+ (基于 Chromium)                                      |
| Brave   | ❓             | 测试版       | Brave 1.63+                                                    |
| Safari  | ❓             | 不可用       | -                                                              |

</details>

## 浏览器设置

### Chrome/Brave/Edge 设置

<details open>
<summary><b>使用原生自动画中画</b></summary>
<br>

1. 启用自动画中画功能（设置）

   ```
   设置 → 隐私和安全 → 网站设置 → 其他权限
   ```

   启用"**自动进入画中画模式**"

2. 配置 Chrome Flags
   访问 `chrome://flags` 并启用：
   - `#video-picture-in-picture-controls-update-2024`
   - `#media-session-enter-picture-in-picture`
   - `#document-picture-in-picture-animate-resize`

> **⚠️ Chrome 137.0.7151.15+ 用户重要提示:**
> 如果您使用的是 Chrome Beta 137.0.7151.15 或更高版本，还需启用：
>
> - `#browser-initiated-automatic-picture-in-picture`
>
> 这个 flag 只在页面没有注册 `enterpictureinpicture` handler 时起作用：此时由 Chrome 自己打开 PiP。脚本总开关为 ON 时会注册该 handler，Chrome 改为调用它，所以不需要这个 flag。总开关为 OFF 或脚本被禁用时它才生效。

</details>

> **说明：** 脚本可以注册 Media Session 回调并尝试请求 PiP，但不能替 Chrome 授予自动画中画权限。如果 Chrome 返回 `NotAllowedError`，增加重试、直接调用回调都不能制造新的用户手势。
>
> `#auto-picture-in-picture-on-window-occluded` 控制其他窗口完全遮住 Chrome 时的自动 PiP。`#browser-initiated-automatic-picture-in-picture` 允许 Chrome 在页面没有注册 `enterpictureinpicture` handler 时自行打开标准视频 PiP。这两个 flag 不是同一功能。启用原生路径时，先关闭用户脚本单独测试浏览器行为。
>
> 所有 flag 保持 `Default` 时，脚本仍保留自己的回退路径。但在窗口最小化等场景，Chrome 可能要求重新点击页面后才允许下一次直接请求。

> **最小化只在点击后生效一次？** 窗口最小化会把页面隐藏，但页面上没有用户手势。用户脚本无法制造手势，所以脚本自己的请求只在你最后一次点击页面或按键后约 5 秒内有效。点最小化按钮、任务栏或系统快捷键都不算。要绕开这个限制，有两条可重复的路子：
>
> 1. **让 Chrome 来触发（不需要点击）。** 把站点权限“自动进入画中画模式”设为允许，再在 `chrome://flags` 启用 `#auto-picture-in-picture-on-window-occluded`，然后重启浏览器。之后有别的窗口完全遮住 Chrome 时，Chrome 会调用脚本注册的 media-session 动作，免手势打开 PiP。最小化不在此列：Chromium 把最小化窗口映射为一种其自动 PiP 逻辑明确放过的隐藏状态，最小化仍需约 5 秒内的页面点击，或走第 2 条。遮挡 flag 属于实验功能，默认关闭，支持 Windows、macOS、Linux 和 ChromeOS。原生路径要求媒体正在播放、最近两秒内有过声音且在顶层框架。静音视频和 iframe 播放器仍走脚本的点击路径。
> 2. **让 PiP 窗口一直开着。** 在脚本菜单里把"Close PiP on return"设为 OFF。第一次点击后打开的窗口在你返回页面时不会关闭，之后再最小化就不需要新的请求。看完后自己关闭即可。不想用鼠标的话，打开"PiP hotkey (Alt+P)"，最小化前按一下 Alt+P：按键也算手势。

### Firefox 设置

<details open>
<summary><b>使用原生自动画中画 (实验性)</b></summary>
<br>

1. 启用实验性自动画中画功能
   ```
   在地址栏输入: about:settings#experimental
   ```
2. 勾选"**picture-in-picture auto-open on tab switch**"（标签页切换时自动打开画中画）选项

3. 对于手动画中画控制：
   ```
   设置 → 常规 → 浏览
   ```
   确保勾选"**启用画中画视频控件 (E)**"

</details>

<details open>
<summary><b>Zen 浏览器 (基于 Firefox)</b></summary>
<br>

Zen 浏览器基于 Firefox，包含类似的自动画中画功能。设置过程类似：

1. 在 Zen 浏览器中访问 `about:settings#experimental`
2. 启用实验性画中画功能
3. 为获得最佳效果，确保使用 Zen 浏览器 120 或更高版本

注意：Zen 浏览器通常包括额外的视频播放性能优化，可以增强画中画体验。

</details>

### 启用开发者模式

所有浏览器安装用户脚本都需要启用开发者模式

## 界面示例

<details open>
<summary><b>配置截图</b></summary>
<br>

### 画中画界面 (Chrome 更新后的控件)

![界面](https://github.com/user-attachments/assets/43697cdd-c785-4d83-bbf8-6d0bbc45f0a3)

![画中画实现](https://github.com/user-attachments/assets/0a4740d9-088a-4f07-a702-6baa55f66dc6)

</details>

## 已知限制

- 脚本不能控制 Chrome flag 或站点权限。
- 点击后的第一次请求可能成功，但瞬时用户激活过期后，Chrome 可能拒绝后续直接请求。
- 官方 Media Session 自动 PiP 路径只有在 Chrome 判断页面符合条件并提供 PiP 请求令牌时才会工作。条件包括最近两秒内有过声音且媒体在顶层框架；静音视频和 iframe 播放器依赖脚本基于手势的路径。
- 窗口最小化和窗口被遮挡是两种不同的浏览器状态。用户脚本可以观察页面可见性，但不能强制 Chrome 为每一轮最小化授予自动 PiP 权限。

## 技术实现

<details>
<summary><b>高级浏览器 API</b></summary>
<br>

- 利用 `navigator.mediaSession` API 控制画中画
- 自定义操作处理程序管理画中画状态
- 跨浏览器兼容层
- 智能功能检测
- 渐进增强方法
- 对不支持的浏览器提供优雅的降级方案

</details>

## 项目统计

<details open>
<summary><b>Star 历史</b></summary>
<br>

<a href="https://www.star-history.com/#hong-tm/Auto-Picture-in-Picture&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=hong-tm/Auto-Picture-in-Picture&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=hong-tm/Auto-Picture-in-Picture&type=Date" />
   <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=hong-tm/Auto-Picture-in-Picture&type=Date" />
 </picture>
</a>

</details>

## 资源链接

<details open>
<summary><b>文档与参考</b></summary>
<br>

| 资源                        | 链接                                                                                                                                                                 |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chrome 自动画中画文档       | [官方文档](https://developer.chrome.com/blog/automatic-picture-in-picture?hl=zh-cn)                                                                                  |
| Firefox 自动画中画 (实验性) | [Firefox 博客](https://blog.nightly.mozilla.org/2024/08/26/streamline-your-screen-time-with-auto-open-picture-in-picture-and-more-these-weeks-in-firefox-issue-166/) |
| 画中画 API 规范             | [W3C 规范](https://w3c.github.io/picture-in-picture)                                                                                                                 |
| Firefox 画中画用户指南      | [Firefox 支持](https://support.mozilla.org/zh-CN/kb/Firefox%20%E7%9A%84%E7%94%BB%E4%B8%AD%E7%94%BB%E5%8A%9F%E8%83%BD)                                                |

</details>

## 支持项目

如果您觉得这个用户脚本有用，可以考虑支持其开发：

[![在爱发电支持](https://img.shields.io/badge/支持-爱发电-blue.svg)](https://afdian.com/a/h1789)
