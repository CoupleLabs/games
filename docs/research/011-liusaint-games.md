# 011 · liusaint 小游戏集

[返回总表](README.md) · 开发示例 · [liusaint/games](https://github.com/liusaint/games) · **137 Stars**

2026-12-12 采样，仓库最近推送于 2017-04-13（UTC）。可对照本站的数独、扫雷、蛇、2048。

## 小型合集里的数独生成器

仓库用四个目录收录扫雷、数独、蛇和 2048，均与本站有玩法交集。最有参考价值的是名为 soduku 的数独目录。进入页面后，玩家可以指定难度，脚本将其限制在 5 到 50 之间并用作挖空数。

界面上有三个容易混淆的动作。「完成」检查结果，「重置」重新生成棋盘并挖空，「重玩本局」保留当前题目重新填写。挖空数量描述的是可见提示的多少，单凭这个数字无法判断唯一解或所需推理步骤。

## 对照四宫格数独

本站的[题库](../../games/sudoku/levels.js)包含 24 道 4×4 固定题，[交互层](../../games/sudoku/app.js)能切换动物和数字、重开当前题、进入下一题。双方都允许重试，固定题更方便老师指出某一关，生成题更适合反复练习。[PuzzleForge](014-puzzleforge.md)还展示了如何记录错误，适合想了解练习表现的人。

## 设计边界

保留现有关卡编号和完成记录。若增加随机练习，应将「重玩本题」与「换一道」分开，并在出题前检查可解性和唯一解。用同一题连续重玩，确认题面相同，再切回固定关卡，确认原进度没有变化。

## 核对依据

仓库快照 `b97b4a13` · [README.md](https://github.com/liusaint/games/blob/b97b4a13f8771c1762735862774e8cf6daee8d88/README.md) · [soduku/index.html](https://github.com/liusaint/games/blob/b97b4a13f8771c1762735862774e8cf6daee8d88/soduku/index.html) · [soduku/soduku.js](https://github.com/liusaint/games/blob/b97b4a13f8771c1762735862774e8cf6daee8d88/soduku/soduku.js)
