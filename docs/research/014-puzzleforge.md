# 014 · PuzzleForge

[返回总表](README.md) · 益智合集 · [hoangsonww/PuzzleForge-Game-Hub](https://github.com/hoangsonww/PuzzleForge-Game-Hub) · **17 Stars**

2026-12-12 采样，仓库最近推送于 2026-09-27（UTC）。可对照本站的猜词、数独、翻牌、扫雷。

## 一局结束后还能看到什么

路由将猜词、分组、数独、数字运算、翻牌、扫雷与设置、统计页分开。猜词用颜色反馈五字母猜测，数独使用 9×9 棋盘，翻牌按难度调整牌数。统计页汇总总局数和胜率，还按玩法分别显示猜测次数、错误数或步数等均值。

扫雷尤其值得单独看。玩家切到插旗模式后，点击棋格会走标记逻辑，切回后才揭开。剩余雷数与当前标记有关。这让触摸设备也能通过明确的按钮执行次要操作。

## 本站也有相近玩法，衡量标准不同

本站[扫雷](../../games/minesweeper/app.js)将标记绑定到 contextmenu 事件。[翻牌](../../games/memory/app.js)在 2、4、6 对模式把错牌显示时间延长至 1.2 秒，经典 8 对为 0.5 秒。儿童练习与竞速的节奏不同，跨模式合并平均用时会掩盖差异。

与 [Browser Games](015-wavde-games.md) 侧重「今天完成了什么」相比，PuzzleForge 更关心「长期表现如何」。它采用 React 与 Express 服务，本站要实现本地分项记录可以沿用现有存储。

## 先验证触屏，再决定统计

先测试显式「揭开／插旗」切换。单次轻触只能产生一个动作，当前模式需同时有文字和视觉提示，重新开始应回到揭开模式。若增加成绩摘要，分开记录翻牌的配对档位、数独完成题数和扫雷难度，避免把不同单位相加。

## 核对依据

仓库快照 `3d4a4f2e` · [README.md](https://github.com/hoangsonww/PuzzleForge-Game-Hub/blob/3d4a4f2e311279a7b20912fb6d9ee578053ed3da/README.md) · [src/App.tsx](https://github.com/hoangsonww/PuzzleForge-Game-Hub/blob/3d4a4f2e311279a7b20912fb6d9ee578053ed3da/src/App.tsx) · [src/pages/Statistics.tsx](https://github.com/hoangsonww/PuzzleForge-Game-Hub/blob/3d4a4f2e311279a7b20912fb6d9ee578053ed3da/src/pages/Statistics.tsx) · [src/pages/MinesweeperGame.tsx](https://github.com/hoangsonww/PuzzleForge-Game-Hub/blob/3d4a4f2e311279a7b20912fb6d9ee578053ed3da/src/pages/MinesweeperGame.tsx)
