# 010 · 3kh0 lite

[返回总表](README.md) · 综合合集 · [3kh0/3kh0-lite](https://github.com/3kh0/3kh0-lite) · **185 Stars**

2026-12-12 采样，仓库最近推送于 2024-09-11（UTC）。可对照本站的 2048 及变体。

## 从封面墙找到 2048 的不同版本

首页把开始游戏和工具设置分开。进入 Projects 后，页面读取配置文件，用标题、封面路径和目标链接生成卡片，按标题筛选，并提供返回顶部按钮。配置含 145 条记录，其中同时有 2048、Cupcake 2048 和 Doge 2048。

对记得画面的人，缩略图能提示主题。对只想找玩法的人，相近标题容易占据同一屏幕。因此目录条目数与不同规则的数量应分开看。

## 与本站的卡片和模式比较

[本站首页](../../index.html)用命令名和一句话描述目标，文字可以直接解释规则。[Memory](../../games/memory/app.js)把多种配对数量放在一次进入后的选择中。3kh0 将主题变体分别陈列，更容易让人一眼区分画面，但也拉长了列表。与 [gfiles](006-gfiles.md) 相比，它还需要成功读到 JSON 才能生成卡片。

## 可借鉴的做法

继续按玩法保留一张卡，卡上列出可选模式。若引入预览，先试七巧板、数织和水管这三款靠图形才能快速理解的游戏。检查窄屏下标题和模式仍可读，图片失败时文字和相对链接仍可用。本站部署在项目子路径，需保留相对路径。

## 核对依据

仓库快照 `d5cf6bb7` · [index.html](https://github.com/3kh0/3kh0-lite/blob/d5cf6bb79a6427ada99e7f2e31425325f454565d/index.html) · [projects.html](https://github.com/3kh0/3kh0-lite/blob/d5cf6bb79a6427ada99e7f2e31425325f454565d/projects.html) · [config/games.json](https://github.com/3kh0/3kh0-lite/blob/d5cf6bb79a6427ada99e7f2e31425325f454565d/config/games.json)
