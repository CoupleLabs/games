# 001 · Phaser 小游戏集

[返回总表](README.md) · 开发示例 · [channingbreeze/games](https://github.com/channingbreeze/games) · **2,343 Stars**

2026-12-12 采样，仓库最近推送于 2024-02-18（UTC）。可对照本站的 2048 和迷宫寻路。

## 从 2048 看一份可运行的教学示例

开发者可以按目录挑例子，既能找到完整游戏，也能单独研究自动寻路、拖放等交互。目录名末尾的 3 标明 Phaser 3 案例。对想学某个操作的人，找到相关代码本身就是一次成功的使用。

以 2048 为例，入口页加载 Phaser、滑动识别脚本和主逻辑。玩家滑动后看到方块变化、当前分与最高分。主脚本同时包含手势检查、绘制和计分，适合顺着画面找到对应实现。

## 同样一局合并，谁在使用它

两边都支持滑动、分数反馈和单独访问游戏。本项目在[浏览器交互](../../games/2048/app.js)中处理按键、滑动和本地最高分，[规则模块](../../games/2048/game-core.js)可在页面外验证合并结果。Phaser 合集适合读引擎示例，本站方便给同一规则换输入方式并回归测试。

与 [HTML5 Games](007-html5-games.md) 相比，此处的组织单位是开发案例，后者把选游戏的菜单保留在屏幕上。样例目录含非游戏页面，因此不能将目录数与本站的 27 张游戏卡直接相减。

## 可借鉴的做法

若要吸引贡献者，可给 2048 补一条从手势到规则再到测试的阅读路径。验收时让首次接触项目的人找到「一回合一块只能合并一次」的规则及[用例](../../games/2048/tests/game-core.test.js)。玩家首页仍保留直接开局入口。

## 核对依据

仓库快照 `dadba9f7` · [README.md](https://github.com/channingbreeze/games/blob/dadba9f73f06a17ced843414b3f67266d9d701e0/README.md) · [2048/index.html](https://github.com/channingbreeze/games/blob/dadba9f73f06a17ced843414b3f67266d9d701e0/2048/index.html) · [2048/js/main.js](https://github.com/channingbreeze/games/blob/dadba9f73f06a17ced843414b3f67266d9d701e0/2048/js/main.js)
