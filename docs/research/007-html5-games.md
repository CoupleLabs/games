# 007 · HTML5 Games

[返回总表](README.md) · 综合合集 · [TomMalbran/games](https://github.com/TomMalbran/games) · **401 Stars**

2026-12-12 采样，仓库最近推送于 2024-02-19（UTC）。可对照本站的蛇、街机。

## 从地址栏直达一台街机

首页默认打开 Bounce，顶部菜单共列出 7 款游戏。若地址带有 #snake，页面加载时会读取片段，更新标题和选中项，再把对应子页面放入 iframe。切换游戏时外层菜单仍然保留。

进入 Snake 后，开始菜单可以选 Easy、Medium、Hard、Super 四档。暂停后可继续，高分界面也能按这四档查看记录。对追求成绩的玩家而言，下一轮的参照对象是同一难度下的自己。

## 同样的暂停与重试，不同的目标

本站[贪吃蛇界面](../../games/snake/index.html)提供分数、状态、暂停、重开和方向键，开局没有四档选择。[游戏页导航](../../games/robot/index.html)使用普通相对链接切换页面。两个站点都能直达指定游戏，本站有独立页面路径，外层框架则可以保持菜单位置。

[So Many Games](004-so-many-games.md)用穿墙改变碰撞规则，这里的难度入口提供了另一个方向。想比较成绩时，应先确定每档规则一致。

## 最小实验

给蛇增加两个固定速度档，只变移动间隔，沿用同一棋盘、碰撞和计分规则。分别保存最佳成绩。验证切档时旧计时器停止、暂停可恢复、两个档位的记录互不覆盖。保留当前直达链接即可试验。

## 核对依据

仓库快照 `ad25e5be` · [index.html](https://github.com/TomMalbran/games/blob/ad25e5be146850942cb42cf98c2c342a8a45cea2/index.html) · [snake/index.html](https://github.com/TomMalbran/games/blob/ad25e5be146850942cb42cf98c2c342a8a45cea2/snake/index.html)
