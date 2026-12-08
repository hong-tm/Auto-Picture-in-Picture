# 符号地图 — 任务入口与符号表

定位方式：全文搜索符号名（`class VideoController`、`#onVisibilityChange`…）。**本目录不写行号、行数、测试数**——它们随每次改动过期，过期即误导（见 AGENTS.md 根因 7）。

## 任务 → 入口

| 任务 | 符号 | 要点 |
|------|------|------|
| 加站点 | `VideoController.VIDEO_SELECTORS` | hostname `includes()` 按**插入序**匹配：更具体的键（`"live.bilibili.com"`）必须排在宽键（`"bilibili.com"`）之前，否则宽键先命中。`music.youtube.com` 无需单独键：`youtube.com` 的选择器直接命中其 `#movie_player video`。 |
| 改触发行为 | `#onVisibilityChange` | 唯一触发入口：隐藏+播放→进 PiP（`userActivation.isActive` 时同步，否则 300/100ms 定时器）；可见→退出 + `setupMediaSession()` 刷新（别的标签页可能刚切了总开关）。`enablePiP` 拒绝可见页的脚本请求，受 `Settings.enabled`（media-control 的 `browserAction` 绕过总开关）和 `#userDismissed` 约束。`#onVideoPlaying` 在隐藏页补进。脚本请求在途（`#entryPending`）时到达的浏览器动作记入 `#browserQueued`，任何请求结束后（守卫退出、被拒或成功都算）、页面仍隐藏时补跑，不丢弃——无论在途的是脚本还是浏览器自己的请求。 |
| PiP 请求与回退 | `VideoController.requestPictureInPicture` | 无 PiP API 时静默返回 false；Brave/Edge focus+play 变通；请求被拒→静默记日志返回 false，**无重试循环**（当前所有浏览器都有 `mediaSession`）。无新手势的 NotAllowedError 在原生 Chrome 上是预期，最小化场景尤其如此。 |
| 原生 vs 脚本退出的竞争 | `#onEnterPiP` / `#onLeavePiP` / `disablePiP` | 隐藏期发生的任何 `enterpictureinpicture`（`document.hidden`，不论谁发起的请求，含脚本自己带激活的请求）= 浏览器所有 → `#browserPiP = true`：Chromium 返回时也会关隐藏期打开的窗，脚本立即 exit 会与之竞争挂死（真机 2026-12-09 YT Music）。同一隐藏周期内浏览器动作触发过的窗口也算浏览器所有：隐藏页上浏览器动作一到（`enablePiP` 首个守卫前）就置 `#browserPiP` = true，脚本重入不清除该标记（窗口可能被复用；Chromium 关窗跟随 action 而非哪个请求赢下，立即 exit 会与浏览器竞争挂死；不按 reason 门控，旧版 Chromium 无该字段）。返回时 `disablePiP` 给浏览器 **1 秒**先关自己的窗（竞争退出可能把原生关闭挂死），再复查 `document.hidden`/`#resume`/`#browserPiP`/`Settings.closeOnReturn`，只关浏览器没关掉的。可见页上用户手动开的 PiP 默认返回仍关（`Settings.closeOnReturn` 可关掉）。 |
| 菜单与设置 | `Settings` / `Menu` | `enabled`/`closeOnReturn`/`hotkey` 默认 true/true/false；GM 存储键 `settings`，无 GM 时 `localStorage` 键 `auto-pip-settings`；**每次访问都重读存储**（不缓存），跨标签页即时生效，toggle 保存整个新对象。`Menu.setup(onToggle, onDiagnostics)` 注册四条命令（两开关 + 快捷键开关 + 诊断）；已匹配页面里的同源子框架（`#inMatchedPage`，如 YouTube live_chat）不注册，跨源 top 的嵌入播放器照常注册；每次返回页面重跑，只有标签会变（`#state`）才重注册；enabled 开关触发 `onToggle`（`initialize` 接到 `setupMediaSession`），因为原生 Auto PiP 也会触发该 action。 |
| 快捷键 | `#onKeyDown` / `togglePiP` | 默认关（`Settings.hotkey`）。只在顶层框架（`window.top === window.self`）挂 window capture `keydown`；只认 `isTrusted` 的 Alt+P（`code === "KeyP"`，无 Ctrl/Meta/Shift、非 repeat、目标不是可编辑元素）。打开：显式用户动作，绕过总开关与 `#userDismissed`，直接标准 `video.requestPictureInPicture()`（请求前不得插入重试链；激活按时间计），从不置 `#browserPiP`，成功打开也不清它（只有请求收尾时无 PiP 元素，`#settleEntry` 才清；标记清时窗口算脚本所有，`closeOnReturn` 开则返回立即关；已有的浏览器所有标记保留，返回仍走 1 秒让行）；`#entryPending` 时直接跳过且不记录（在途请求自己记结果，被抑制则不记；记 pending 会在抑制收尾后残留）；收尾共用 `#settleEntry`（补跑 `#browserQueued`）。关闭：`#browserPiP` 且距上次返回不足 1 秒（`#returnedAt`，与 `disablePiP` 让行同一时长）时什么都不做（不与浏览器竞争）；过了让行期浏览器不会再关它（`closeOnReturn` 关闭时只能靠按键关），照常关闭。否则置 `#userDismissed = true` 再 exit——`#onLeavePiP` 只在隐藏页改写该标记，所以这次可见页关闭能挡住下一次隐藏自动重开，返回页面清掉。 |
| 诊断 | `diagnostics` / `showDiagnostics` / `#lastAttempt` | 只存最近一次尝试 `{source auto\|browser\|manual, outcome opened\|rejected\|no-video\|not-playing\|unsupported, error, hidden, activation, at}`；`#beginAttempt` 在任何 await 前快照；被开关/可见页/已开/dismiss 等抑制的入口不算尝试、不进 `#lastAttempt`，另记 `#lastSkip`（来源 + 原因 pip-open\|pending\|queued\|dismissed\|switch-off\|returned），互不覆盖。另输出一行只读内部状态（pending/queued/dismissed/browserOwned/pip open\|stale\|none），供真机排查卡住的状态。错误名经 `requestPictureInPicture(video, attempt)` 的可选参数带回（围栏字节不动）。输出固定顺序，`console.info` 与 `prompt()` 用同一行文本供复制；`video found` 只读复查站点选择器（导航清掉缓存后仍准，不锁定、不挂监听）；不含 URL/标题，无新 `@grant`。 |
| Media Session | `setupMediaSession` | 仅 `Settings.enabled` 时注册 `enterpictureinpicture`，否则注册 `null`（= 注销，把 PiP 留给浏览器和播放器）；Menu 切换与每次返回页面都会重跑——原生 Auto PiP 可能早于 `visibilitychange` 触发。handler 被调用时再查一次 `Settings.enabled`：别的标签页刚关了总开关而本页还没返回时，只放行 `details.enterPictureInPictureReason === "useraction"`（浏览器 PiP 按钮），其余注销自己并返回。`#userDismissed` 时（隐藏页手动关闭或快捷键关闭）带 reason 的自动入口（非 `useraction`）也不开；无 reason 字段的旧版 Chromium 照旧放行。 |
| 视频发现 | `getVideoElement` / `#shorts` / `#findVideoElement` / `#queryVideo` | `#siteSelectors` 选站点选择器，`#queryVideo` 做一次同步扫描并锁定（快捷键直接用它，避免异步重试吃掉手势）；`#findVideoElement` 在其上重试 ≤5，锁进 `#lastVideoElement` 直到断连或 `yt-navigate-finish`；Shorts 用 `["#shorts-player video"]`（`ytd-reel-video-renderer[is-active]` 线上已匹配不到，已删）。 |
| SPA 导航 | `#addEventListeners` / `#installBilibiliNavigationWatch` | YouTube：`yt-navigate-finish` 丢缓存；B 站（含直播）：Navigation API `currententrychange` + `popstate` → 300ms 防抖重扫。**绝不补丁页面 `history`**：Firefox Xray 下页面调不了沙箱函数，会断站点路由。 |
| PiP 事件挂载 | `#syncPipListeners` | enter/leave/playing 三个监听始终跟当前 video（leave 后重同步）；事件在 video 元素上，不在 document。 |
| observer 生命周期 | `#setVideoObserverActive` + `#setupVideoObserver` 回调 | 锁定视频后：可见页断开 MutationObserver，隐藏页保持连接（同一隐藏期的后续替换也要看到）；SPA 导航/查找失败/leave-PiP 时重连；返回时视频仍连着就断开。回调过滤变动：未锁定时只有「新增了 `<video>`」的批次才触发扫描（聊天 iframe 空转）；锁定视频丢失后任何变动都重扫。harness 的 `flushMutations()` 默认给一条新增 video 记录。 |
| 页面清理 | `pagehide` 监听 | bfcache 感知（`persisted` 跳过）。 |
| 浏览器嗅探 | `BrowserDetector` | UA 缓存；只暴露 `isEdge`/`isBrave`/`isChromiumBased`。 |

## 符号表

| 符号 | 类型 | 职责 |
|------|------|------|
| `Logger` | class | 批量调试日志；`DEBUG=false`（发布态）时休眠 |
| `Settings` | class | 持久化开关 `enabled` / `closeOnReturn` / `hotkey`；每次访问重读存储；GM 存储 + localStorage 回退 |
| `Menu` | class | 注册四条 Tampermonkey 菜单命令（三开关 + 诊断）、切换后刷新标签；enabled 开关通知 `onToggle`（媒体会话刷新），诊断命令调 `onDiagnostics` |
| `BrowserDetector` | class | UA 嗅探缓存；无 Firefox 标志、不做 PiP 支持探测 |
| `VideoController` | class | 全部运行时逻辑；文件末尾创建单例 |
| `VideoController.#debounce` | 私有方法 | 按函数体为键的防抖（清理时统一清） |
| `VideoController.#setupVideoObserver` | 私有方法 | 建 MutationObserver + video-added 过滤（见上表 observer 行） |
| `VideoController.#setVideoObserverActive` | 私有方法 | observer 幂等连接/断开 |
| `VideoController.#syncPipListeners` | 私有方法 | PiP 监听从旧视频解绑、绑到当前视频 |
| `VideoController.#installBilibiliNavigationWatch` | 私有方法 | 监听 Navigation API `currententrychange` 与 `popstate` |
| `VideoController.#rescanAfterNavigation` | 私有方法 | B 站 SPA 导航后重找视频；未激活+播放中则重进 PiP |
| `VideoController.#shorts` | 私有方法 | 仅按 URL 判断 YouTube Shorts 页 |
| `VideoController.#onVisibilityChange` | 私有 handler | 唯一触发入口；返回页还负责刷新媒体会话 |
| `VideoController.#onVideoPlaying` | 私有 handler | 隐藏页上锁定视频开始/恢复播放时补进 |
| `VideoController.#onEnterPiP` / `#onLeavePiP` | 私有 handler | enter 把隐藏期的任何进入（不论谁请求，含脚本自己的请求）归类为浏览器所有；leave 在隐藏页记录用户手动关闭（可见页不改写 `#userDismissed`）、重同步监听、重开 observer |
| `VideoController.#settleEntry` | 私有方法 | 请求收尾：清 `#entryPending`、无 PiP 时清 `#browserPiP`、隐藏页补跑 `#browserQueued`；`enablePiP` 与 `togglePiP` 共用 |
| `VideoController.#onKeyDown` | 私有 handler | Alt+P 过滤后调 `togglePiP`（见上表快捷键行） |
