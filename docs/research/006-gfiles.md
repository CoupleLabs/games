# 006 · gfiles

[返回总表](README.md) · 综合合集 · [BinBashBanana/gfiles](https://github.com/BinBashBanana/gfiles) · **551 Stars**

2026-12-12 采样，仓库最近推送于 2022-10-20（UTC）。可对照本站的 2048、蛇、打砖块。

## 同一个列表容纳不同运行环境

根页自动转到 list.html。列表按 HTML5、Gameboy Advance、NES、Flash 等分区，玩家可以输入名称，页面直接隐藏不匹配的链接。2048、Breakout 和 Snake 属于 HTML5 区。

不同分区背后有不同启动方式。HTML5 游戏链接指向自己的目录，另有 webretro 入口，Flash 列表把不同文件名作为参数交给同一页面。能在清单里找到某个项目，只能证明存在入口，无法保证对应内容今天仍能启动。

## 保留纯链接的价值

和[本站首页](../../index.html)一样，目录本身就包含可点击的链接。与 [3kh0 lite](010-3kh0-lite.md) 在浏览器取得配置后再生成卡片相比，已有链接的方式少了一次首屏数据请求。本站所有游戏都在浏览器内运行，按历史平台分类对想找推理题或双人游戏的访客帮助有限。

## 适合移植的交互

让搜索增强现有链接，输入时隐藏不匹配的卡片和空分组。标题和检索词做相同的大小写、空格处理。用「2048」「四子棋」「connect four」验证中英文查找，再禁用脚本确认首页仍能进入每个游戏页面。

## 核对依据

仓库快照 `60ade17d` · [index.html](https://github.com/BinBashBanana/gfiles/blob/60ade17d1d047469b3141a9e272094b52d4882ff/index.html) · [list.html](https://github.com/BinBashBanana/gfiles/blob/60ade17d1d047469b3141a9e272094b52d4882ff/list.html)
