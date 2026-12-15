# 面向 8 岁儿童的益智化改造与全站防沉迷计划

- **状态**：实施中（Phase 0 与 Phase 1A）
- **日期**：2026-12-14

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

- （实施完成后补充实际改动、测试统计、截图证据与后续 1B/1C/1D 事项）
