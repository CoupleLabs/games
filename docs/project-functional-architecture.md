# 项目功能架构

本文描述当前实现与维护边界，大厅与游戏目录更新于 2026-12-15。开发命令和按变更选择验证的方法见 [README](../README.md)，代理工作约束见 [AGENTS.md](../AGENTS.md)。

## 目录与职责

| 路径 | 职责 |
| --- | --- |
| `index.html` | 当前门户，链接到 `games/<name>/index.html` |
| `games/<name>/` | 当前维护的游戏源码 |
| `src/style.css` | 门户和当前游戏共用的基础样式、统一顶部返回栏（`.page-topbar`）及窄屏隐藏侧栏规则 |
| `src/portal.js`、`src/portal.css`、`src/arcade.svg` | 首页静态卡片的搜索、筛选、随机启动、设置及样式 |
| `src/library.js` | 管理大厅偏好、进度汇总（`mini-games:progress-summary:v1`）与页面访问记录 |
| `src/guardian-core.js`、`src/guardian.js` | 全站防沉迷纯逻辑与 DOM 护眼遮罩/家长控制面板（全站 32 页静态引入，存储键 `mini-games:guardian:v1`、`mini-games:guardian:lease`） |
| `src/play.css` | 五子棋、黑白棋、扫雷和贪吃蛇的页面布局与共用控件样式 |
| `src/sidebar.js` | 尚未接入页面的侧栏模块；当前游戏使用 HTML 内联导航 |
| `v1/` | 历史页面和游戏快照，继续随站点发布，不与当前版本自动同步 |
| `scripts/build-site.js` | 将当前静态资源打包到 `_site/` |
| `scripts/check-site.js` | 检查打包后的静态 HTML 链接、资源与 README 游戏路由 |
| `scripts/preview-v1-migration.js` | 历史布局转换工具，单独生成 `_migration-preview/` |
| `scripts/tests/` | 构建与路径检查的回归测试 |
| `docs/plans/` | 历史设计/实施记录与未来计划格式 |
| `.github/workflows/deploy-pages.yml` | PR 验证，以及主分支/手动触发的 Pages 发布 |

## 游戏模块

当前有 31 个游戏：`2048`、`breakout`、`chess`、`circus`、`codebreaker`、`connect4`、`gomoku`、`hackerword`、`hangman`、`invaders`、`lightsout`、`make-ten`、`maze`、`memory`、`minesweeper`、`nonogram`、`patterns`、`pipes`、`pong`、`reversi`、`robot`、`simon`、`slider`、`snake`、`sokoban`、`sudoku`、`symmetry`、`tangram`、`tictactoe`、`traffic`、`xiangqi`。

典型模块结构为：

```text
games/<name>/
├── index.html          # 页面、控件与脚本加载顺序
├── styles.css          # 游戏专用样式
├── app.js              # DOM、输入、渲染与浏览器生命周期
├── game-core.js        # 规则、状态及转换，可在 Node 中测试
└── tests/*.test.js     # Node 内置测试运行器
```

规则模块通常兼容浏览器全局变量与 Node CommonJS。修改时保持已有的模块导出与脚本加载契约，不将 DOM 操作引入纯规则模块。

- 国际象棋还包含 `content.js`、`mode-core.js`、`progress-core.js`、`ai.js` 和本地 `vendor/chess.min.js`。页面使用经典脚本加载本地棋库；旧计划中的 CDN 方案属于历史记录。进度持久化使用 `localStorage`，变更时保留已有存档兼容性或提供迁移。
- 中国象棋包含独立 `ai.js`。人机模式执黑时前端自动翻转棋盘与上下方标注。重复局面判罚是常见长将/长捉的近似处理，复杂模糊局面保守判和，不应描述为完整竞赛裁判系统。
- 国际象棋实战复盘在独立棋局上重放当前对局的着法。复盘中棋盘只读，复制 FEN、将军标记和最后一步高亮都对应所选局面，讲解和闯关沿用各自的记录。
- 五子棋在 `games/gomoku/game-core.js` 沿四个轴向判定连续五子及以上，提供三档本地启发式 AI、威胁点（冲四/活三）与提示函数，历史记录供人机/双人悔棋使用。
- 四子棋、井字棋与五子棋均在各自 `game-core.js` 中内置三档本地 AI 与战术提示（井字棋另含「消失井字棋」3 子队列变体），偏好与战胜星级分别保存在 `mini-games:<id>:prefs:v1` 和 `mini-games:<id>:ai-wins:v1` 并上报进度汇总。
- 英语猜猜乐（`hangman`）内置 8 类 91 个小学二三年级词条与三档难度/气球提示，英语拼词侦探（`hackerword`）内置 3/4/5 字母共 72 词与三色软键盘；两者均支持浏览器 `speechSynthesis` 朗读（依赖运行环境），已学词汇保存在 `mini-games:<id>:learned:v1` 并上报大厅进度。
- 黑白棋在 `game-core.js` 处理八方向翻子、自动跳过和局面评分，页面在悔棋、重开和切换模式时取消待执行的电脑落子。
- 马戏跳火圈在 `games/circus/levels.js` 定义 5 个主题关卡及无尽加演配置，在 `games/circus/game-core.js` 以固定步长模拟抛物线水平惯性、可变跳高、落地缓冲、关卡倒计时、双连/升降火圈与单/宽火盆；`app.js` 采用 2x 画布与帧间插值渲染，提供选关、多点触控手机手柄与可选 WebAudio 8-bit 音效/音乐。最高分与通关关卡存入 `mini-games:circus:best:v1` 和 `mini-games:circus:cleared:v1`，禁用存储时回退到页面内存。
- 数字打砖块（`breakout`）已重构为 2x HiDPI Canvas + `1/120 s` 固定步长物理引擎（`levels.js` 定义 8 个数学规则关），保留 `guardian:pause`/`guardian:resume` 监听，星级与偏好保存在 `mini-games:breakout:stars:v1` 和 `mini-games:breakout:prefs:v1` 并上报进度汇总。
- 算术防线（`invaders`）已重构为 2x HiDPI Canvas + `1/120 s` 固定步长引擎，包含 7 档心算关卡（每关 10 波飞碟），保留 `guardian:pause`/`guardian:resume` 监听，星级与偏好保存在 `mini-games:invaders:stars:v1` 和 `mini-games:invaders:prefs:v1` 并上报进度汇总。
- 角度乒乓（`pong`）已重构为 2x HiDPI Canvas + `1/120 s` 固定步长物理引擎，提供三档可战胜电脑与同机双人模式、击球后反弹轨迹预览与角度提示，保留 `guardian:pause`/`guardian:resume` 监听，星级与偏好保存在 `mini-games:pong:ai-wins:v1` 和 `mini-games:pong:prefs:v1` 并上报进度汇总。
- 棋类 AI 在浏览器内进行本地搜索。当前项目没有服务端或 OpenAI API 运行依赖。

儿童游戏保持独立页面与局部样式：固定题库使用 `levels.js`（凑十由核心生成可配完的牌局），七巧板使用 `geometry.js`，小车解堵使用分片运行的 `solver.js`。翻牌和 Simon 在原页面增加儿童模式；推箱子另有 `kids-levels.js` 和 `solver.js`，新用户默认进入儿童模式，保留经典 `LEVELS` 及旧核心调用。11 个原 v1 壳页面（`2048`、`breakout`、`invaders`、`pong`、`lightsout`、`codebreaker`、`xiangqi`、`connect4`、`tictactoe`、`hangman`、`hackerword`）已移除内联 `!important` 样式覆写并统一为中文界面与 `.page-topbar` 返回栏。完成记录与模式偏好使用各游戏独立的版本化 localStorage 键；禁用存储仍可正常游戏。

数织每日题使用 UTC 日期对应的天数对题库长度取余，`?daily=1` 可直接进入。仅将最近完成日期写入 `mini-games:nonogram:daily:v1`，不覆盖原有普通关卡存档。

首页以静态链接作为游戏目录，分类和别名由卡片的 `data-tags` 和 `data-alias` 提供。大厅使用 `mini-games:library:v1` 保存默认分类、收藏列表、历史开关和最近三个游戏标识，按进入页面的顺序去重。关闭记录或清空最近列表均不会修改收藏和单款游戏的进度。大厅优先读取数独和儿童推箱子的原有存档，其余游戏回退读取 `mini-games:progress-summary:v1` 进度汇总（如 `circus` 已接入通关数上报）。防沉迷状态与家长设置保存在 `mini-games:guardian:v1`，多标签页通过 `mini-games:guardian:lease` 租约防止重复计时；5 款实时循环游戏（`circus`、`snake`、`breakout`、`invaders`、`pong`）监听 `guardian:pause` / `guardian:resume` 暂停或恢复时钟。数字滑块用合法移动生成可解的初始布局，最佳步数按棋盘大小分别保存。

各游戏独立维护，共用样式会影响多个页面。新增游戏时补齐门户卡片、游戏页的访问记录脚本、相关游戏导航与 README 在线目录；发布检查从目录发现游戏，不依赖固定数量。`.pen` 文件是设计参考，不参与运行。

## 打包与 URL

正常构建不转换页面、不从 `v1` 回写当前源码。`node scripts/build-site.js` 重建 `_site/`，复制 `index.html`、`src/`、`games/` 和 `v1/`，排除 `tests/` 与 `.pen` 文件。

```text
_site/
├── index.html
├── src/
├── games/<name>/
└── v1/
    ├── index.html
    └── games/<name>/
```

| 内容 | 本地从仓库或产物根目录提供 HTTP 服务 | GitHub Pages 路径 |
| --- | --- | --- |
| 门户 | `/` | `/games/` |
| 当前游戏 | `/games/<name>/` | `/games/games/<name>/` |
| 共享资源 | `/src/style.css` | `/games/src/style.css` |
| 历史门户 | `/v1/` | `/games/v1/` |
| 历史游戏 | `/v1/games/<name>/` | `/games/v1/games/<name>/` |

Pages 项目基路径为 `/games/`，源码目录也叫 `games/`，因此当前游戏 URL 包含两层 `games`。例如：[2048](https://couplelabs.github.io/games/games/2048/)。保留现有路径结构，并使用相对链接兼容本地和 Pages 部署。

站点不需要 npm 安装、打包器或服务端。共享样式引用了外部 Google Fonts；静态资源检查不保证外部字体服务可用。

## 验证与发布

PR 工作流运行当前游戏和站点工具测试，构建产物并检查路径；不会部署。推送 `main` 或手动运行工作流时，验证成功后上传同一份产物并部署。CI 使用 Node.js 22，发布权限仅用于部署任务。

检查器遍历产物中的当前和历史 HTML，以实际 Pages 基路径解析静态、带引号的 `href`/`src`，验证本地目标存在、门户包含所有当前游戏，以及 README 在线目录完整且路由有效。它不检查 JavaScript 动态生成的链接、浏览器运行行为或远程资源可用性。UI 修改仍需相应浏览器验证。

规则变更优先验证受影响游戏。共享资源、导航或发布变更运行全量当前测试与产物检查；历史游戏逻辑变更再运行对应 `v1` 测试。通过后仅在新修改、失败或未决问题出现时追加验证。

## 历史布局转换

旧的 `scripts/build.js` 已更名为 `scripts/preview-v1-migration.js`。该工具把 `v1/games/` 页面套用终端布局，输出到 `_migration-preview/`，用于复查历史转换效果。它不属于正常构建或发布流程，且不会修改 `games/`、`src/` 或 `v1/`。

`_site/` 和 `_migration-preview/` 都是可重新生成的本地产物，已忽略于 Git。当前源码的后续修复直接维护在 `games/` 中。
