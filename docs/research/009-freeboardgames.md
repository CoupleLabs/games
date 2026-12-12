# 009 · FreeBoardGames.org

[返回总表](README.md) · 专项棋类 · [freeboardgames/FreeBoardGames.org](https://github.com/freeboardgames/FreeBoardGames.org) · **302 Stars**

2026-12-12 采样，仓库最近推送于 2026-02-15（UTC）。可对照本站的四子棋。

## 在四子棋中观察对手选择

[四子棋产品页](https://www.freeboardgames.org/en/play/fourinarow)在开局前提供在线好友和同机好友两个选项。前者分享链接，后者共用设备。规则说明紧跟在选择区下方，描述七列六行、棋子下落，以及横竖斜线四子获胜。

平台围绕 boardgame.io 接入游戏，开发环境同时运行网页端和在线对局后端，并支持按游戏运行测试。这里观察到的两种模式只对应四子棋，不能由此推断每个游戏都具备同样的对手选项。

## 同样的落子规则，不同的开局成本

本站的[四子棋交互](../../games/connect4/app.js)直接创建一局，点击列后轮流落子，[规则模块](../../games/connect4/game-core.js)判断结果。同机玩家少一次选择，远程好友却不能只靠分享本站页面进入同一局。

[Browser Games](015-wavde-games.md)还展示了邀请链接加返回码的连接方式。对玩家来说，差别在于是否需要额外交换一次信息。对维护者来说，前者需要运营联机服务，后者也要处理连接失败。

## 先把现有能力说清楚

在首页给四子棋、井字棋标明「同机双人」，给两种象棋同时标明「同机双人」「人机」。让两人从首页挑一款能立即开始的游戏，观察是否误以为需要账号、第二台设备或邀请码。若考虑远程对局，再单独评估同步和重连。

## 核对依据

仓库快照 `41a0077b` · [README.md](https://github.com/freeboardgames/FreeBoardGames.org/blob/41a0077b7e76c1050b28f67537f00705a9095ed5/README.md)
