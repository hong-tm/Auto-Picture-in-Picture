# 发布史与真机验证记录

## 发布史

- v1.4（2025-06）：初始发布。
- v1.4.1：bugfix 链——PiP 事件挂到 video 元素、B 站站内换片保持 PiP、锁定后停 observer、删死代码、回归套件 `node test/run.js` 上线。
- v1.5.0（PR #5）：窗口切换也触发（issue #4）；`pagehide` bfcache 感知清理。
- v1.5.1：可见页 blur 不触发；拒绝请求不再误标成功；触发时序收紧。
- v1.5.2（PR #6?）：返回即退 PiP；Shorts 选当前播放器；换片保留 leave 监听。
- v1.5.3（PR #8）：浏览器所有 PiP 返回时交给浏览器关，不竞争退出；按请求来源区分，不猜浏览器版本。
- v1.5.4 + 7-bugfix 链（工作区迭代，用户真机验证）：隐藏页换元素/缓冲后重进、断连视频不阻塞、Firefox Xray 风险消除（Navigation API）、可见页手动 PiP 焦点恢复不关、隐藏页手动关闭后不再弹、无 PiP API 浏览器静默、document-start 容错。
- v1.6.0（PR #10，2026-11-09 合入 main）：GM 菜单双开关 + 原生 Auto PiP 配合（自发隐藏期进入判浏览器所有 + 1 秒浏览器优先关闭）+ 新站点（live.bilibili.com、music.youtube.com）+ observer 过滤 + 清理死重试/死选择器。同 PR 内三个跟进修复：总开关注销 Media Session action、Settings 每次访问重读、返回页刷新 handler。
- v1.6.1（council 审查轮，分支 `fix/v1.6.1-council`）：浏览器动作不再被在途请求吞掉（`#browserQueued`，含守卫退出与排在失败浏览器请求后面的重跑）；同隐藏周期伴随浏览器动作的窗口返回时标回浏览器所有（真机 2026-11-11 实锤：立即 exit 与浏览器自身关闭竞争会挂死 PiP）；别的标签页关总开关后旧 handler 不再触发原生 PiP；同源子框架不重复注册菜单、返回时刷新标签；隐藏期持续监听 video 替换（含同一隐藏期的第二次替换：锁定新 video 时隐藏页不断开 observer）。README 最小化说明改为两条可持续路径（整窗遮挡 flag / 关闭「返回时关闭」；最小化不在遮挡 flag 覆盖内——Chromium 把最小化映射为 kHidden，auto-PiP helper 不处理）。
- v1.7.0（扩展方向 council 3 轮定路线，分支 `feat/v1.7-hotkey-diagnostics`）：可选 Alt+P 快捷键（默认关；只顶层框架；绕过总开关；返回后 1 秒内不碰浏览器所有窗口（2026-12-09 起；之前为一律不碰）；可见页手动关闭挡住下次隐藏重开）+「Show PiP diagnostics」菜单（最近一次尝试的来源/结果/错误名、内部状态标志、最近一次跳过原因）；Media Session 非 useraction 的进入请求遵守用户手动关闭。默认关的理由：未验证与其他 Alt+P 处理者（如 PiP 扩展）共存，静默更新不应给页面加快捷键。后续路线：v1.8 可选任意站点（Tampermonkey 用户匹配试点 + 精确 host 包）；Document PiP 只做带中止条件的 spike。

## 真机验证记录

- 2026-11-03：Chrome 155 Canary——最小化后 `requestPictureInPicture` 无手势被 NotAllowedError 拒；点击后 >5 秒再最小化同样失败（确认手势根因）。headless 访问 B 站两次被验证码拦。
- 2026-11-06：live-check 真页全过（YouTube 看片/Shorts、B 站视频、YT Music、B 站直播房间 1）；选择器 `#live-player video` / `.live-player-ctnr video` 真房间确认。
- 2026-11-09（v1.6.0 合入前用户验证）：Tampermonkey 真机——遮挡与切页 OK；最小化需近期点击，与文档一致（原生路径未开时属预期）。
- 2026-11-11（v1.6.1 诊断构建取证）：切 tab 回来黑屏占位「以画中画模式播放」、无 PiP 窗、无 leave、刷新才恢复。日志实锤：脚本请求赢下开窗（近 5 秒点击激活窗口内）+ 队列补跑的浏览器动作发现 PiP 已开、未标回浏览器所有 → 返回时跳过 1 秒让行立即 exit，与浏览器自己的关闭竞争 → `exitPictureInPicture` 永不返回。修复：补跑动作发现 PiP 已开（隐藏页）在 `enablePiP` 首个守卫置回 `#browserPiP`。
- 2026-11-20（v1.7.0 分支，agent live-check，非真机）：夹具全过（含 Alt+P 开/关、关后隐藏不重开）；真页 YouTube 看片/Shorts/Music、B 站直播通过，B 站视频首跑超时，两分支复跑均通过，判网络抖动。Tampermonkey 真机验证待用户。
- 2026-12-09（v1.7.0 用户定向真机测试，Chromium）：Alt+P 四站点开关、输入框不触发、关后切走不弹均通过；YT Music 上 Alt+P 开/关后第二次切走再返回黑屏卡死，清单第 8 条也未过。调试构建日志：隐藏时脚本凭按键留下的激活自己开窗（未经浏览器动作，`#browserPiP` 为 false），0.4 秒后返回立即 `exitPictureInPicture`，永不返回、无 leave。修复：隐藏期的任何进入都按浏览器所有走 1 秒让行；快捷键只在返回后 1 秒内让行。同日用户用调试构建复测 YT Music：十余次快速切换每轮都由浏览器在约 10 毫秒内自关（Left PiP），脚本未发 exit，无黑屏；第 8 条返回后浏览器已关窗，Alt+P 可重开，用户认可。
