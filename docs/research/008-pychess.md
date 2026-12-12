# 008 · PyChess

[返回总表](README.md) · 专项棋类 · [pychess/pychess-variants](https://github.com/pychess/pychess-variants) · **327 Stars**

2026-12-12 采样，仓库最近推送于 2026-12-10（UTC）。可对照本站的中国象棋、棋局分析。

## 从规则页走向局面分析

在[中国象棋规则页](https://www.pychess.org/variants/xiangqi)了解棋种后，可以在[分析页](https://www.pychess.org/analysis/xiangqi)查看棋盘、走法列表和 FEN。分析界面提供本地浏览器引擎、多条候选路线、最佳着法箭头、评估显示和棋谱导出选项。

仓库说明区分了棋盘显示和规则计算，使用 chessgroundx 显示棋盘，Fairy-Stockfish 系列工具参与合法走法、引擎对弈和分析。这种分工让同一类复盘操作能够覆盖多种棋。

## 同样是人机对弈，局后能做什么

本站[中国象棋](../../games/xiangqi/index.html)支持选择对手、难度和悔棋。[国际象棋](../../games/chess/index.html)则已有复制 FEN、解题提示、课程逐步回放。[内容库](../../games/chess/content.js)有 9 道杀棋题和 6 条讲解。PyChess 允许针对任意待研究局面查看候选路线，本站的讲解能给初学者预先写好的解释。

[FreeBoardGames.org](009-freeboardgames.md)解决的是如何邀请对手，PyChess 更值得用于研究「为什么这一步不好」。

## 建议先打通教学和实战

先在国际象棋中提供本局走法回看，允许选择一步并复制当时的 FEN。用短局验证回到开局、末步、退出回看后棋盘和原对局一致。引擎评分可独立评估下载体积和运算时间，初版不必依赖它。

## 核对依据

仓库快照 `2d1fea13` · [README.md](https://github.com/pychess/pychess-variants/blob/2d1fea13c5dbd65478a95af17a6fc3b8e7164af2/README.md)
