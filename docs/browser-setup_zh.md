# 浏览器设置与限制

**语言：** [English](browser-setup.md) | 中文

返回 [README](../README_zh.md)。

所有设置保持默认时脚本就能用。本页内容都是可选的：让浏览器自带的自动画中画一起帮忙，或解释某些场景为什么不生效。

- [Chrome、Edge、Brave](#chromeedgebrave)
- [最小化只在点击后生效一次](#最小化只在点击后生效一次)
- [Firefox 与 Zen](#firefox-与-zen)
- [已知限制](#已知限制)
- [参考资料](#参考资料)

## Chrome、Edge、Brave

### 原生自动画中画支持状态

| 浏览器  | 原生自动画中画 | 状态       | 可用版本                  |
| ------- | -------------- | ---------- | ------------------------- |
| Chrome  | ✅             | 默认开启   | Chrome 134+（切换标签页） |
| Firefox | ✅             | 实验性功能 | Firefox 130+              |
| Edge    | ❓             | 测试版     | Edge 137+（基于 Chromium）|
| Brave   | ❓             | 测试版     | Brave 1.63+               |
| Safari  | ❓             | 不可用     | -                         |

### 让浏览器一起帮忙

1. 打开站点权限：

   ```
   设置 → 隐私和安全 → 网站设置 → 其他权限
   ```

   启用"**自动进入画中画模式**"。

2. 在 `chrome://flags` 启用：
   - `#video-picture-in-picture-controls-update-2024`
   - `#media-session-enter-picture-in-picture`
   - `#document-picture-in-picture-animate-resize`

`#browser-initiated-automatic-picture-in-picture`（Chrome 137.0.7151.15+）只在页面没有注册 `enterpictureinpicture` handler 时起作用：此时由 Chrome 自己打开 PiP。脚本总开关为 ON 时会注册该 handler，Chrome 改为调用它，所以不需要这个 flag。总开关为 OFF 或脚本被禁用时它才生效。

`#auto-picture-in-picture-on-window-occluded` 是另一个 flag，控制其他窗口完全遮住 Chrome 时的自动 PiP。启用任一原生路径时，先关闭用户脚本单独测试浏览器行为。

脚本可以注册 Media Session 回调并尝试请求 PiP，但不能替 Chrome 授予自动画中画权限。如果 Chrome 返回 `NotAllowedError`，增加重试、直接调用回调都不能制造新的用户手势。

## 最小化只在点击后生效一次

窗口最小化会把页面隐藏，但页面上没有用户手势。用户脚本无法制造手势，所以脚本自己的请求只在你最后一次点击页面或按键后约 5 秒内有效。点最小化按钮、任务栏或系统快捷键都不算。要绕开这个限制，有两条可重复的路子：

1. **让 Chrome 来触发（不需要点击）。** 把站点权限“自动进入画中画模式”设为允许，再在 `chrome://flags` 启用 `#auto-picture-in-picture-on-window-occluded`，然后重启浏览器。之后有别的窗口完全遮住 Chrome 时，Chrome 会调用脚本注册的 media-session 动作，免手势打开 PiP。最小化不在此列：Chromium 把最小化窗口映射为一种其自动 PiP 逻辑明确放过的隐藏状态，最小化仍需约 5 秒内的页面点击，或走第 2 条。遮挡 flag 属于实验功能，默认关闭，支持 Windows、macOS、Linux 和 ChromeOS。原生路径要求媒体正在播放、最近两秒内有过声音且在顶层框架。静音视频和 iframe 播放器仍走脚本的点击路径。
2. **让 PiP 窗口一直开着。** 在脚本菜单里把"Close PiP on return"设为 OFF。第一次点击后打开的窗口在你返回页面时不会关闭，之后再最小化就不需要新的请求。看完后自己关闭即可。不想用鼠标的话，打开"PiP hotkey (Alt+P)"，最小化前按 Alt+P：按键也算用户手势。

## Firefox 与 Zen

1. 在地址栏打开 `about:settings#experimental`，勾选"**picture-in-picture auto-open on tab switch**"。
2. 需要手动控制画中画时，确认 `设置 → 常规 → 浏览 → 启用画中画视频控件` 已勾选。

Zen 浏览器基于 Firefox，同样使用 `about:settings#experimental` 里的这个选项。

## 已知限制

- 脚本不能控制 Chrome flag 或站点权限。
- 点击后的第一次请求可能成功，但瞬时用户激活过期后，Chrome 可能拒绝后续直接请求。
- 官方 Media Session 自动 PiP 路径只有在 Chrome 判断页面符合条件并提供 PiP 请求令牌时才会工作。条件包括最近两秒内有过声音且媒体在顶层框架；静音视频和 iframe 播放器依赖脚本基于手势的路径。
- 窗口最小化和窗口被遮挡是两种不同的浏览器状态。用户脚本可以观察页面可见性，但不能强制 Chrome 为每一轮最小化授予自动 PiP 权限。

## 参考资料

- [Chrome 自动画中画文档](https://developer.chrome.com/blog/automatic-picture-in-picture?hl=zh-cn)
- [Firefox Nightly 博客：标签页切换自动画中画](https://blog.nightly.mozilla.org/2024/08/26/streamline-your-screen-time-with-auto-open-picture-in-picture-and-more-these-weeks-in-firefox-issue-166/)
- [W3C 画中画 API 规范](https://w3c.github.io/picture-in-picture)
- [Firefox 画中画用户指南](https://support.mozilla.org/zh-CN/kb/Firefox%20%E7%9A%84%E7%94%BB%E4%B8%AD%E7%94%BB%E5%8A%9F%E8%83%BD)
