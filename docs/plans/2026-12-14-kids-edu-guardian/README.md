# 面向 8 岁儿童的益智化改造与全站防沉迷计划

- **状态**：Phase 0 与 Phase 1（1A/1B/1C/1D）已全部完成；Phase 2–4 待实施
- **日期**：2026-12-14（Phase 0 / 1A 完成于 2026-12-15）

## 目标与范围

将当前 31 款静态小游戏分阶段升级为面向 8 岁儿童（小学二～三年级）的益智游戏馆，并建立全站生效的护眼防沉迷与家长控制体系。

- **包含范围**：全部 31 款 `games/<name>/` 当前游戏、`index.html` 大厅与 `src/` 共享脚本。
- **明确不包含**：不修改历史快照 `v1/`；不引入 npm 依赖或后端服务；保留纯静态托管与 `/games/` Pages 路径结构。

## 关键决策与约束

1. **静态 `<script>` 接入防沉迷**：在全部 32 个页面（大厅 + 31 游戏）紧接 `src/library.js` 后静态引入 `src/guardian-core.js` 与 `src/guardian.js`，以便 `scripts/check-site.js` 与 `scripts/tests/library.test.js` 直接校验覆盖率。
2. **家长 PIN 校验定位**：采用加盐 FNV-1a 32 位迭代 1000 次哈希（同步且兼容非 HTTPS 本地预览），定位为防止 8 岁儿童自行修改设置，不宣称密码学安全；未设 PIN 时通过动态两位数乘法验证门。
3. **暖色护眼主题逐步迁移**：现有游戏颜色大多硬编码在各自样式表中，不强做全站一键换肤；先在防沉迷遮罩与家长面板落地暖色护眼风格，后续每重做一款游戏迁移一款。
4. **最小化暂停钩子 + 捕获阶段键盘拦截**：仅 5 款实时循环游戏（`circus`、`snake`、`breakout`、`invaders`、`pong`）接入 `guardian:pause` / `guardian:resume`；锁定时在 `window` 捕获阶段拦截键盘，防止底层页面继续响应。
5. **跨标签页 `localStorage` 租约计时**：通过 `mini-games:guardian:lease` 租约锁保证任意时刻至多一个可见标签页累计活跃时长，不依赖 `BroadcastChannel`。
6. **「先益智后街机」与 `kids-shell` 延后至 Phase 2**：Phase 0 先落地 `mini-games:progress-summary:v1` 统一进度汇总协议，待各游戏接入通关上报后再做益智解锁街机与今日脑力任务。
7. **公开站点总开关与静态局限**：GitHub Pages 访客默认启用防沉迷（单次 15 分休 3 分、工作日 30 分 / 周末 45 分、21:00–07:30 宵禁、1 次 2 分钟收尾缓冲），家长面板提供「关闭防沉迷」总开关；所有记录存本地 `localStorage`，禁用存储时退回内存状态。

## 阶段与依赖

| 阶段 | 范围与核心交付 | 依赖 |
| --- | --- | --- |
| **Phase 0** | `src/guardian-core.js`、`src/guardian.js` 全站 32 页接入、5 款实时游戏暂停钩子、大厅家长设置按钮、`src/library.js` 进度汇总协议、`circus` 进度上报、单测与文档 | 无 |
| **Phase 1A** | 11 个遗留 v1 页面去 `!important` 覆写与中文化、`src/style.css` 手机端隐藏侧栏；修复 `2048`/`breakout`/`invaders`/`pong`/`snake`/`minesweeper`/`sokoban`/`codebreaker`/`connect4`/`tictactoe`/`xiangqi`/`lightsout`/`hangman`/`hackerword` 的 P0 Bug 与布局缺陷 | Phase 0 |
| **Phase 1B** | `connect4`、`tictactoe`、`gomoku` 补齐分级单人 AI 与战术提示 | Phase 1A |
| **Phase 1C** | `hangman`、`hackerword` 重做小学二三年级英语词库、软键盘与语音朗读 | Phase 1A |
| **Phase 1D** | `breakout`、`invaders`、`pong` 升级 Canvas 物理与数学/角度益智玩法 | Phase 1A |
| **Phase 2** | 现有 10 款儿童益智馆全面升阶至 8 岁难度 + `kids-shell`/`kids-audio` + 「先益智后街机」 | Phase 0 |
| **Phase 3** | 其余经典街机与棋类（`2048`/`lightsout`/`slider`/`sokoban`/`chess`/`reversi`/`memory`/`simon`/`circus`）深度益智化 | Phase 1A / 2 |
| **Phase 4** | 全量回归测试、文档与 Pages 上线收尾 | Phase 1–3 |

## 验收与验证

- **自动化检查**：`node --test games/*/tests/*.test.js scripts/tests/*.test.js`、`node scripts/build-site.js`、`node scripts/check-site.js` 全绿。
- **浏览器验证**：在本地 HTTP 预览下使用桌面（1280×800）与手机（390×844）视口检验防沉迷状态（单次休息、每日上限+缓冲、宵禁、实时游戏暂停、家长面板解锁加时）及 Phase 1A 修复后的 14 款页面（无横向溢出、无手机侧栏霸屏、无控制台报错）。
- **线上部署**：Phase 0 与 Phase 1A 合并推送 `main` 后验证 GitHub Actions 与 Pages 返回 `HTTP 200`。

## 结果与未决事项

### Phase 0 与 Phase 1A 已完成交付
- **Phase 0（提交 `5e25788`）**：新增 `src/guardian-core.js`、`src/guardian.js` 并静态接入大厅及全部 31 款游戏页；为 `circus`/`snake`/`breakout`/`invaders`/`pong` 接入 `guardian:pause`/`guardian:resume`；在大厅新增「家长设置」入口；在 `src/library.js` 扩展 `mini-games:progress-summary:v1` 进度汇总协议并接入 `circus` 通关上报；补齐 `scripts/tests/guardian.test.js` 与 `scripts/tests/library.test.js` 测试。
- **Phase 1A-1（提交 `6026647`）**：清理 11 个遗留 v1 页面（`2048`/`breakout`/`invaders`/`pong`/`lightsout`/`codebreaker`/`xiangqi`/`connect4`/`tictactoe`/`hangman`/`hackerword`）内联 `!important` 覆写与 `overflow: hidden`，统一为 `lang="zh-CN"` 与 `.page-topbar` 返回大厅栏；更新 `src/style.css` 在移动端隐藏 `.sidebar` 并将 `.game-area` 顶部对齐避免桌面端留白下移。
- **Phase 1A-2（P0 修复与单测）**：
  - `2048`：棋盘加 `touch-action: none`，胜利弹窗拦截移动输入并增加「继续挑战」按钮。
  - `breakout`：修复球拍边缘越界（夹紧 `nextX`）与砖块碰撞只翻转 `dy`，补齐准备/暂停态与左边界单测。
  - `invaders`：补齐外星人移动后二次子弹碰撞检测，补齐准备/暂停态与回归单测。
  - `pong`：新增 `轻松`/`标准`/`高手` 三档 AI 节流与球拍上中下三段反弹角，补齐准备/暂停态与可战胜单测。
  - `snake`：将单向缓冲改为 2 步 `pendingDirections` 队列（保留 `pendingDirection` 兼容），补齐满盘胜利 `won: true` 与 2 个单测。
  - `minesweeper`：新增 `safeFirstClick` 延迟布雷（首次点击及 8 邻格必无雷）与 1–8 数字经典配色，补齐 10 种子回归单测。
  - `sokoban`：**方案 A 决策记录**——初始 review 将经典第 3 关（2 箱 3 目标）误判为 P0 不可通关 Bug；核实 `games/sokoban/tests/kids.test.js` 与 `README.md` 均明确保留经典第 3 关多余目标语义，因此仅将新用户默认模式改为 `kids`，保持经典关卡与 `kids.test.js` 不变。
  - `codebreaker` / `connect4` / `tictactoe` / `xiangqi` / `lightsout` / `hangman` / `hackerword`：分别补齐 6 色码与删除键、四子棋悔棋与 4 连高亮、井字棋双色与 3 连高亮、中国象棋人机执黑棋盘翻转与窄屏适配、熄灯游戏避免初始已解/撤销/重玩本局、中文化与 5 字母校验提示。

### 验证结果
- **自动化测试**：`node --test games/*/tests/*.test.js scripts/tests/*.test.js` 共 **194/194** 通过。
- **静态构建与路由校验**：`node scripts/build-site.js && node scripts/check-site.js` 通过（50 个 HTML 页面、31 款当前游戏，零失效链接）。
- **浏览器巡检**：本地 HTTP 预览下使用桌面 `1280×800` 与手机 `390×844` 视口验证防沉迷全流程与 14 款 Phase 1A 页面，零横向溢出、移动端侧栏已隐藏、零控制台报错（截图留存于会话 `scratch/` 与 `scratch/p1a/`）。

### Phase 1B 已完成交付
- **`connect4` 四子棋**：新增三档本地 AI（`easy` 加权随机 + 50% 堵杀、`normal` 避垫子 + 3 层 Negamax、`hard` 避垫子 + 6 层 Negamax，空盘 < 10ms）、`hintFor` 战术提示与列高亮、人机/双人切换、难度星级与大厅进度上报。
- **`tictactoe` 井字棋**：新增三档本地 AI（`hard` 经典模式不败极小极大）、8 岁喜爱的「消失井字棋」变体（每人最多 3 子，第 4 子消除最早落子并提前半透明虚线预告，永不平局）、`hintFor`（含经典双杀 Fork 检测）、难度星级与大厅进度上报。
- **`gomoku` 五子棋**：新增三档本地启发式 AI（连五/活四/活三估值 + 高手 2 层前瞻）、可开关「危险警报」（红圈冲四 / 黄圈活三）、`hintFor` 提示、人机/双人切换与难度星级，并同步更新 `scripts/check-library-browser.cjs` 显式切换双人模式。

### Phase 1C 已完成交付
- **`hangman` 小学英语猜猜乐**：重构为 8 个主题共 91 个小学二～三年级英语词条，新增 `轻松`/`标准`/`挑战` 三档（8/6 气球、首字母提示、挑战档可花费 1 个气球看提示）、`🎈/💥` 气球视觉反馈、浏览器 `speechSynthesis` 朗读与已学词汇统计（`mini-games:hangman:learned:v1` + 大厅进度上报）。
- **`hackerword` 英语拼词小侦探**：重构为 3/4/5 字母各 24 词（共 72 词），移除传统文本输入框，改为与网格实时联动的 QWERTY 三色追踪软键盘 + 物理键盘支持、可开关中文/Emoji 提示、结局长按/按钮朗读与已学词汇统计（`mini-games:hackerword:learned:v1` + 大厅进度上报）。

### Phase 1D 已完成交付
- **1D-1 `breakout` 数字打砖块**：重构为 2x Canvas + `1/120 s` 固定步长物理引擎，新增 `levels.js` 8 个数学规则关（全部/偶数/奇数/5、3、4、6 的倍数/大于 50）、撞错解释提示、挡板击球反弹角显示、选关星级与大厅进度上报。
- **1D-2 `invaders` 算术防线**：重构为 2x Canvas + `1/120 s` 固定步长引擎，新增 7 档心算关卡（20 以内加减、100 以内加减、乘法口诀 2–5/6–9、口诀除法、混合挑战），每关 10 波数字飞碟、答错加速下落与 `≠` 提示、连对加分与星级上报。
- **1D-3 `pong` 角度乒乓**：重构为 2x Canvas + `1/120 s` 固定步长物理引擎，新增三档电脑（`轻松`/`标准`/`高手`）与同机双人模式（键盘 W/S + ↑/↓ 及分屏多点触控）、击球后虚线反弹轨迹与角度标注、入射角 = 反射角提示、三档胜利星级与进度上报。

### 后续待实施事项
- **Phase 2–4**：10 款儿童益智馆升阶、`kids-shell` /「先益智后街机」、其余经典游戏益智化与全量回归。
