# 项目功能架构

本文描述当前实现与维护边界，大厅与游戏目录更新于 2026-12-15。开发命令和按变更选择验证的方法见 [README](../README.md)，代理工作约束见 [AGENTS.md](../AGENTS.md)。

## 目录与职责

| 路径 | 职责 |
| --- | --- |
| `index.html` | 当前门户，链接到 `games/<name>/index.html` |
| `games/<name>/` | 当前维护的游戏源码 |
| `src/style.css` | 门户和当前游戏共用的基础样式、纯本地系统字体栈（零外部字体请求）、全站护眼明色主题（`html[data-theme="warm"]`）、统一顶部返回栏（`.page-topbar`）及窄屏隐藏侧栏规则 |
| `src/portal.js`、`src/portal.css`、`src/arcade.svg`、`src/icon.svg` | 首页静态卡片的搜索、筛选、随机启动、今日脑力小任务、星级徽章、设置、PWA Service Worker 注册及样式 |
| `manifest.webmanifest`、`sw.js` | 离线 PWA 配置文件与同源静态资源缓存脚本（构建时随 `_site/` 发布） |
| `src/library.js` | 管理大厅偏好、进度与星级汇总（`mini-games:progress-summary:v1`）、每日三项均衡脑力任务（`dailyQuests`）与页面访问记录 |
| `src/guardian-core.js`、`src/guardian-quiz.js`、`src/guardian.js` | 全站防沉迷纯逻辑（单次护眼休息与单调时钟防前拨、每日上限、晚间宵禁与跨页放行、默认课前闯关 `puzzleGateScope: 'all' \| 'arcade'`、每日一次满时答题奖励、两步四则运算家长验证与 3 错 60 秒冷静期、系统时钟回拨检测 `clock`、20 条家长审计日志 `auditLog`、错题本 `mistakeIds` 与已解锁卡组 `unlockedIds`）、45 题内联 SVG 图文题库（含 8 类数学动态参数出题生成器、选项打乱与 `KET_VOCAB_MAP` 词库联动）与护眼遮罩/闭眼听故事/WebAudio 提示音/趣味小课堂/知识手账/全站护眼明暗主题（`mini-games:theme:v1`）/家长控制面板（覆盖全站 51 个 HTML 页面，存储键 `mini-games:guardian:v1`、`mini-games:guardian:lease`） |
| `src/kids-audio.js`、`src/kids-shell.js`、`src/kids-shell.css` | 零依赖轻柔 WebAudio 音效合成器（含音阶 `note` 与 `guardian:pause` 挂起）、通关彩带提示、静音按钮挂载与统一进度/益智通关上报（`KidsShell.reportProgress` 联动 `GameLibrary.report` 与 `Guardian.recordSolve`） |
| `src/play.css` | 五子棋、黑白棋、扫雷和贪吃蛇的页面布局与共用控件样式 |
| `src/sidebar.js`、`scripts/sync-game-nav.js` | 32 款当前游戏的单一导航目录清单（UMD 导出 `GAMES_NAV`）及检查/同步各游戏 HTML 内联侧栏链接的工具脚本 |
| `v1/` | 历史页面和游戏快照，继续随站点发布，不与当前版本自动同步 |
| `scripts/build-site.js` | 将当前静态资源打包到 `_site/` |
| `scripts/check-site.js` | 检查打包后的静态 HTML 链接、资源与 README 游戏路由 |
| `scripts/preview-v1-migration.js` | 历史布局转换工具，单独生成 `_migration-preview/` |
| `scripts/tests/` | 构建与路径检查的回归测试 |
| `docs/plans/` | 历史设计/实施记录与未来计划格式 |
| `.github/workflows/deploy-pages.yml` | PR 验证，以及主分支/手动触发的 Pages 发布 |

## 游戏模块

当前有 32 个游戏：`2048`、`breakout`、`chess`、`circus`、`codebreaker`、`connect4`、`gomoku`、`hackerword`、`hangman`、`invaders`、`lightsout`、`make-ten`、`maze`、`memory`、`minesweeper`、`nonogram`、`patterns`、`pipes`、`pong`、`reversi`、`robot`、`simon`、`skyfall`、`slider`、`snake`、`sokoban`、`sudoku`、`symmetry`、`tangram`、`tictactoe`、`traffic`、`xiangqi`。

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

- 国际象棋还包含 `content.js`（15 道不重复的一步杀/两步杀/三步杀题库与大师讲解局）、`mode-core.js`、`progress-core.js`、`ai.js`（支持深度 1 启蒙新手容错档至深度 4）和本地 `vendor/chess.min.js`，并在 `game-core.js` 提供 `getThreatenedSquares` 受攻棋子检测与实战悔棋。页面使用经典脚本加载本地棋库；进度持久化使用 `localStorage` 并上报大厅进度汇总。
- 中国象棋包含独立 `ai.js`，并在 `game-core.js` 内置 6 关经全分支验证的经典杀法残局（`ENDGAME_PUZZLES`：重炮、马后炮、白脸将、铁门栓、双车错、卧槽马）与实时走法/蹩马腿/塞象眼解析（`explainPieceRule`）；页面叠加标准 SVG 九宫米字斜线、将军与上一步高亮及招法提示。人机模式执黑时前端自动翻转棋盘与上下方标注。重复局面判罚是常见长将/长捉的近似处理，复杂模糊局面保守判和，不应描述为完整竞赛裁判系统。
- 国际象棋实战复盘在独立棋局上重放当前对局的着法。复盘中棋盘只读，复制 FEN、将军标记和最后一步高亮都对应所选局面，讲解和闯关沿用各自的记录。
- 五子棋在 `games/gomoku/game-core.js` 沿四个轴向判定连续五子及以上，提供三档本地启发式 AI、威胁点（冲四/活三）与提示函数，历史记录供人机/双人悔棋使用。
- 四子棋、井字棋与五子棋均在各自 `game-core.js` 中内置三档本地 AI 与战术提示（井字棋另含「消失井字棋」3 子队列变体），接入 `kids-audio.js` / `kids-shell.js` 提供轻柔落子/获胜音效与静音开关，偏好与战胜星级分别保存在 `mini-games:<id>:prefs:v1` 和 `mini-games:<id>:ai-wins:v1` 并上报进度汇总。
- 英语猜猜乐（`hangman`）内置 8 类 91 个小学二三年级词条与 20 个 `🎓 KET高频` 词条（共 111 词），英语拼词侦探（`hackerword`）内置 3/4/5 字母共 72 词与 20 个 `🎓 KET 6字母` 词条（共 92 词）与三色软键盘；两者均支持优先练习防沉迷 KET 错题高频词（`Guardian.mistakeKetWords`）以及浏览器 `speechSynthesis` 朗读（依赖运行环境），已学词汇保存在 `mini-games:<id>:learned:v1` 并上报大厅进度。
- 黑白棋在 `game-core.js` 支持 `8×8`（默认）与 `6×6` 棋盘、八方向翻子、自动跳过、三档电脑（贪吃新手/稳健陪练/占角高手）与角位策略解析（`explainHint`），页面在悔棋、重开和切换模式时取消待执行的电脑落子。
- 马戏跳火圈在 `games/circus/levels.js` 定义 5 个主题关卡及无尽加演配置，在 `games/circus/game-core.js` 以固定步长模拟抛物线水平惯性、可变跳高、落地缓冲、关卡倒计时、练习模式（`practiceMode` 冻结计时与免扣命）、双连/升降火圈与单/宽火盆；`app.js` 采用 2x 画布与帧间插值渲染，提供选关、多点触控手机手柄与可选 WebAudio 8-bit 音效/音乐。最高分与通关关卡存入 `mini-games:circus:best:v1` 和 `mini-games:circus:cleared:v1`，禁用存储时回退到页面内存。
- 数字打砖块（`breakout`）、算术防线（`invaders`）与角度乒乓（`pong`）均采用 2x HiDPI Canvas + `1/120 s` 固定步长引擎，保留 `guardian:pause`/`guardian:resume` 监听并上报星级汇总；贪吃蛇（`snake`）保留经典模式默认契约并扩展口算觅食、倍数顺数与穿墙护航模式。
- 经典逻辑与棋盘益智模块（`2048` 翻倍等式/3 次悔棋/守角教练、`minesweeper` 6×6/9×9/12×12/防爆盾/`chordCell`/`deduceHint`、`codebreaker` 3–4 位宝石密码/排除草稿板/`deduceHint`、`lightsout` 3×3–5×5/GF(2) 精确最优解、`slider` 6 步热身/`slideLine` 整排推滑/分层教练、`memory` 跨模态知识卡组/双人轮流、`simon` WebAudio 音阶/倒序反奏记忆）均保持纯规则核心在 Node 中可独立测试。
- 棋类 AI 在浏览器内进行本地搜索。当前项目没有服务端或 OpenAI API 运行依赖。

儿童益智馆 10 款游戏在不改动原有 `levels.js` 固定数组长度与 ID 契约的前提下，在各自 `game-core.js` / `app.js` 中扩展了面向 8 岁儿童的进阶关卡包与交互升级：`make-ten`（凑 20/凑 100/乘法口诀配对）、`patterns`（移除周期换行剧透 + 新增 16 道数列/旋转/3×3 矩阵题）、`sudoku`（新增 6×6 12 关与 9×9 8 关 + 候选笔记，同时保留 `mini-games:sudoku:progress:v1` 24 关大厅兼容存档）、`nonogram`（新增 7×7 8 关与 10×10 6 关 + 滑动连涂）、`tangram`（实时 `pointermove` 磁吸拖拽 + 边缘旋转防越界 + 6 关剪影 + 自由画板）、`traffic`（一体化车身层 + 实时防穿模滑车 + 6 关进阶）、`pipes`（修复锁定端点提示 + 实时通水高亮 + 6 关三通/十字管网）、`symmetry`（滑动连涂 + 8 关四象限/180° 旋转对称）、`maze`（通道快走 + 8 关钥匙门/胡萝卜/冰川滑道 + 每日迷宫）、`robot`（积木预算 3 星评价 + 子程序「函数 F1」与收集星星 8 关）。推箱子保留 `kids-levels.js` 与经典 `LEVELS`，补充角落与 `2×2` 死锁说明及星级评分。完成记录与模式偏好使用各游戏独立的版本化 localStorage 键；禁用存储仍可正常游戏。

数织每日题使用 UTC 日期对应的天数对题库长度取余，`?daily=1` 可直接进入。仅将最近完成日期写入 `mini-games:nonogram:daily:v1`，不覆盖原有普通关卡存档。

《荒地疾行 · 十岛空降》（`games/skyfall/`）保留全彩 3D 投影画布和触屏控件，顶部的折叠菜单沿用站点导航样式。页面按顺序加载经典脚本，先由 `game-core.js` 提供局时配置（含 `?mode=kids` 10 分钟少儿科考版、`?mode=quick` 30 秒版与默认长局）、计分、投篮抛物线轨迹、八方位指南针（`compassBearing`）、10 项算术登塔/航行/气象科考任务（`EXPLORER_QUESTS`）与防灾科学提示（`scienceTipFor`），再加载地形、角色和交互模块，最后由 `app.js` 启动游戏并监听 `guardian:pause` / `guardian:resume` 同步暂停模拟与 WebAudio，科考进度写入 `mini-games:skyfall:quests:v1` 并上报大厅进度汇总。机舱默认飞行 600 秒，`K` 可跳过等待，`L` 跳出，`O` 开伞。`climate.js` 控制四季、昼夜和灾害，`realms.js` 处理穿梭、飞行、守卫、岛屿沉没与复原。高塔按当前楼层生成物资，避免绘制全部 600 层。

首页以静态链接作为游戏目录，分类和别名由卡片的 `data-tags` 和 `data-alias` 提供。大厅使用 `mini-games:library:v1` 保存默认分类、收藏列表、历史开关和最近三个游戏标识，按进入页面的顺序去重。关闭记录或清空最近列表均不会修改收藏和单款游戏的进度。大厅优先读取数独和儿童推箱子的原有存档，其余游戏回退读取 `mini-games:progress-summary:v1` 进度汇总（如 `circus` 已接入通关数上报）。防沉迷状态与家长设置保存在 `mini-games:guardian:v1`（含跨页持久化的 `session.curfewBypassUntil` 临时宵禁放行），多标签页通过 `mini-games:guardian:lease` 租约防止重复计时；6 款当前实时循环游戏（`circus`、`snake`、`breakout`、`invaders`、`pong`、`skyfall`）、4 款 `v1/` 历史实时游戏、`robot` 自动步进、`simon`/`hangman`/`hackerword` 音视频回放以及 `chess` 杀棋计时（`shiftPuzzleStartTime`）均监听 `guardian:pause` / `guardian:resume` 暂停或恢复。数字滑块用合法移动生成可解的初始布局，最佳步数按棋盘大小分别保存。

各游戏独立维护，共用样式会影响多个页面。新增游戏时补齐门户卡片、游戏页的访问记录脚本、相关游戏导航与 README 在线目录；发布检查从目录发现游戏，不依赖固定数量。`.pen` 文件是设计参考，不参与运行。

## 打包与 URL

正常构建不转换页面、不从 `v1` 回写当前源码。`node scripts/build-site.js` 重建 `_site/`，复制 `index.html`、`manifest.webmanifest`、`sw.js`、`src/`、`games/` 和 `v1/`，排除 `tests/` 与 `.pen` 文件。

```text
_site/
├── index.html
├── manifest.webmanifest
├── sw.js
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

站点不需要 npm 安装、打包器或服务端，且已移除所有外部字体网络请求，配合 `manifest.webmanifest` 与 `sw.js` 支持添加到主屏幕及离线访问。

## 验证与发布

PR 工作流运行当前游戏和站点工具测试，构建产物并检查路径；不会部署。推送 `main` 或手动运行工作流时，验证成功后上传同一份产物并部署。CI 使用 Node.js 22，发布权限仅用于部署任务。

检查器遍历产物中的当前和历史 HTML，以实际 Pages 基路径解析静态、带引号的 `href`/`src`，验证本地目标存在、门户包含所有当前游戏，以及 README 在线目录完整且路由有效。它不检查 JavaScript 动态生成的链接、浏览器运行行为或远程资源可用性。UI 修改仍需相应浏览器验证。

规则变更优先验证受影响游戏。共享资源、导航或发布变更运行全量当前测试与产物检查；历史游戏逻辑变更再运行对应 `v1` 测试。通过后仅在新修改、失败或未决问题出现时追加验证。

## 历史布局转换

旧的 `scripts/build.js` 已更名为 `scripts/preview-v1-migration.js`。该工具把 `v1/games/` 页面套用终端布局，输出到 `_migration-preview/`，用于复查历史转换效果。它不属于正常构建或发布流程，且不会修改 `games/`、`src/` 或 `v1/`。

`_site/` 和 `_migration-preview/` 都是可重新生成的本地产物，已忽略于 Git。当前源码的后续修复直接维护在 `games/` 中。
