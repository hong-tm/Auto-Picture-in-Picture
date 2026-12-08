# 仓库结构 — 文件职责

## 目录

```
./
├── pip.js            # 整个用户脚本：全部逻辑，唯一发布产物
├── test/
│   ├── run.js        # 回归套件入口：发现 test/*.test.js 并逐个运行
│   ├── harness.js    # 零依赖 node:vm 假 DOM harness（能力边界见 testing.md）
│   ├── *.test.js     # 按主题分文件的回归测试（状态矩阵、触发时序、菜单设置等）
│   ├── live-check.js # 真浏览器检查：CDP 隔离 world，需 Playwright；CI 跑 --fixture-only
│   ├── performance.js / performance-browser.js  # 独立性能脚本（不进回归套件）
│   └── performance-*.md                            # 性能测量记录
├── .github/workflows/ci.yml  # PR 检查：离线回归 + live-check 夹具（headless Chromium）
├── README.md         # 用户入口：一句话、安装、站点、菜单开关、问题指路（保持短）
├── README_zh.md      # 中文 README（与英文同步维护）
├── CHANGELOG.md      # 英文更新日志；新版本条目写这里，不写进 README
├── CHANGELOG_zh.md   # 中文更新日志（与英文同步）
├── docs/browser-setup.md / browser-setup_zh.md  # 浏览器设置、最小化绕法、已知限制、参考链接
├── AGENTS.md         # 主入口：根因与规则（保持简短）
└── docs/agent/       # 拆分的参考文件（本目录）
```

## 约束

- 无构建、无 bundler、无 package.json；改动直接进 `pip.js`。`node test/run.js` 纯 Node 零依赖；live-check 需要 Playwright 和 Chromium，CI 只装在 runner 临时目录，不往仓库加依赖。
- 发布产物只有 `pip.js`，经 GreasyFork 分发（脚本 id 516762）；头部元数据是发布契约（见 AGENTS.md 硬约束与根因 7 的文档规则）。
