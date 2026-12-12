# 002 · Blockly Games

[返回总表](README.md) · 专项教育 · [blockly-games/blockly-games](https://github.com/blockly-games/blockly-games) · **1,374 Stars**

2026-12-12 采样，仓库最近推送于 2024-07-19（UTC）。可对照本站的迷宫、机器人。

## 从拼合积木到自己表达算法

[官方课程说明](https://blockly.games/about?lang=en)把不同游戏串成一条学习路径。Puzzle 先教积木形状，Maze 引入循环和条件，Bird 强化条件，Turtle 用嵌套循环画图。Pond Tutor 再交替展示积木和 JavaScript，最终进入开放任务。

以 [Maze](https://blockly.games/maze?lang=en&level=1) 为例，玩家排列指令、运行、观察走到哪里，再修改方案。后续游戏改变任务场景，让玩家用绘图等新任务验证自己是否理解了重复。官网另提供可下载的离线版本。

## 本项目已有两段相邻的练习

[迷宫寻路](../../games/maze/index.html)让孩子直接控制路线，[机器人送快递](../../games/robot/index.html)让孩子先编排再运行或单步检查。[指令规则](../../games/robot/game-core.js)限定单层重复，次数为 2 到 4。两边都把抽象步骤变成可观察的移动。本站的两款游戏在首页独立排列，Blockly 用课程说明解释为什么接着玩下一款。

[GCompris](012-gcompris.md)适合参考如何选到难度合适的起点，Blockly 更适合参考同一概念如何逐步增加表达能力。

## 一次小范围验证

先用同一条短路线设计三次任务，依次让孩子亲自走、排出逐步指令、把连续前进改为重复。最后换一张地图，观察能否主动使用重复。若仍需示范，优先调整示例和单步反馈，暂缓引入条件语法。

## 核对依据

仓库快照 `5d2ff6f3` · [README.md](https://github.com/blockly-games/blockly-games/blob/5d2ff6f39207f7ed31e3d11ba1de277c85efe4c2/README.md)
