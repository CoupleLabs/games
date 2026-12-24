# Mini Games

This repository contains small browser games.

## Online

- [Home](https://couplelabs.github.io/games/)
- [马戏跳火圈](https://couplelabs.github.io/games/games/circus/)
- [五子棋](https://couplelabs.github.io/games/games/gomoku/)
- [黑白棋](https://couplelabs.github.io/games/games/reversi/)
- [数字滑块](https://couplelabs.github.io/games/games/slider/)
- [2048](https://couplelabs.github.io/games/games/2048/)
- [Breakout](https://couplelabs.github.io/games/games/breakout/)
- [Snake](https://couplelabs.github.io/games/games/snake/)
- [Tic Tac Toe](https://couplelabs.github.io/games/games/tictactoe/)
- [Minesweeper](https://couplelabs.github.io/games/games/minesweeper/)
- [Memory Match](https://couplelabs.github.io/games/games/memory/)
- [Connect Four](https://couplelabs.github.io/games/games/connect4/)
- [Hangman](https://couplelabs.github.io/games/games/hangman/)
- [Hackerword](https://couplelabs.github.io/games/games/hackerword/)
- [Invaders](https://couplelabs.github.io/games/games/invaders/)
- [Simon](https://couplelabs.github.io/games/games/simon/)
- [Skyfall · 荒地疾行 · 十岛空降](https://couplelabs.github.io/games/games/skyfall/)
- [Chess Arena](https://couplelabs.github.io/games/games/chess/)
- [Codebreaker](https://couplelabs.github.io/games/games/codebreaker/)
- [Lights Out](https://couplelabs.github.io/games/games/lightsout/)
- [Pong](https://couplelabs.github.io/games/games/pong/)
- [Sokoban](https://couplelabs.github.io/games/games/sokoban/)
- [Xiangqi](https://couplelabs.github.io/games/games/xiangqi/)

- [迷宫寻路](https://couplelabs.github.io/games/games/maze/)

- [图形规律](https://couplelabs.github.io/games/games/patterns/)

- [四宫格数独](https://couplelabs.github.io/games/games/sudoku/)

- [七巧板](https://couplelabs.github.io/games/games/tangram/)

- [小车解堵](https://couplelabs.github.io/games/games/traffic/)

- [对称画画](https://couplelabs.github.io/games/games/symmetry/)

- [凑十配对](https://couplelabs.github.io/games/games/make-ten/)

- [接通水管](https://couplelabs.github.io/games/games/pipes/)

- [机器人送快递](https://couplelabs.github.io/games/games/robot/)

- [看数字画图](https://couplelabs.github.io/games/games/nonogram/)

## Game Settings and discovery

The portal has 32 games, plus a **今日脑力小任务 (Daily Brain Quests)** banner that recommends three balanced daily challenges across math, logic, and spatial/English/coding skills. Search by Chinese or English name, combine a search with a category, or launch a random game from the current results. The children's filter includes 10 dedicated activities and three games with an optional children's mode. The `同机双人` (`duo`) filter lists six two-player board games (`chess`, `connect4`, `gomoku`, `reversi`, `tictactoe`, `xiangqi`), while `pong` and `memory` also offer optional on-page two-player modes. Cards display completed progress and earned `★N` star badges when available. With JavaScript disabled the directory links remain available.

Open 游戏设置 (Game Settings) to choose the default category or turn recent history on or off. By default, the three most recently opened games are remembered in this browser, including visits via direct links. Turning history off clears this list without deleting individual game progress. Local storage is optional for these portal features.

Use the star beside a game to add or remove a favorite. 收藏 shows your favorites independently of recent history and can be set as the default category. Sudoku and children's Sokoban show completed levels and the last selected level when available. Opening a level starts from its initial layout. Classic Sokoban saves its own selected level and does not show a children's resume link.

- [GitHub product research](docs/research/README.md)
- [Game Settings and expansion plan](docplus/2026-12-12-game-settings-and-games.md)

## 防沉迷与家长设置

大厅、全部 32 款正式游戏页以及 `v1/` 全部 18 个历史归档页（全站共 51 个 HTML 页面）均内置轻量化防沉迷、护眼提醒与**语数英图文趣味小课堂**（`src/guardian-core.js`、`src/guardian-quiz.js`、`src/guardian.js`），默认参数面向 8 岁儿童：

- **每日课前趣味闯关（默认开启，可配置范围）**：内置 45 张定制彩色 SVG 插画题卡，覆盖**🧮 数学巧算与奥数**（15 题，其中 8 类高频题型支持**动态参数随机出题**并实时重绘 SVG 图示，选项自动随机打乱防背位置，附「速算口诀/奥数锦囊」）、**📖 语文故事与好词好句**（15 题，附「好词好句百宝箱」与 `🔊 朗读`）、**🔤 KET 趣味英语**（15 题，附英式 `🔊 朗读` 与「KET 满分锦囊」）。答错的题目自动加入错题本并优先复现（带「🔄 错题复习」标签），答对即解锁收藏进 **📚 我的知识手账**；KET 错题高频词还会自动优先推送到 `Hangman` 与 `Hackerword` 练习。默认每日首次进游戏答对 3 题解锁全站畅玩；家长可切换「全部游戏 / 仅街机游戏 / 关闭」。
- **单次连续游玩与防盯屏**：15 分钟后进入 3 分钟护眼休息（20-20-20 远眺引导），休息开始与结束提供轻柔 WebAudio 提示音，支持点击「🎧 闭眼听成语/历史小故事」在不看屏幕的情况下收听故事；距锁定最后 15 秒顶部胶囊切换醒目倒计时提醒。同时监测鼠标/触控移动、手柄输入，并在页面隐藏或关闭瞬间回写精确游玩时长。
- **每日上限与知识充电加时**：工作日 30 分钟、周末 45 分钟，到点后提供 1 次 2 分钟收尾缓冲（「打完这一关」），以及每日限 1 次的「🎓 语数英闯关 3 题 · 奖励 +5 分钟」（家长可设为 0–15 分钟，0 为关闭）。
- **晚间宵禁与防篡改加固**：21:00 – 次日 07:30 暂停游玩（家长点击「本次忽略宵禁(30分)」后全站跨页放行 30 分钟）。锁屏界面已移除“忘记密码”自解绕过，未设 PIN 时家长验证升级为两步四则运算（`a × b + c`，避开 `×11` 速算题），连续输错 3 次触发 60 秒冷静期锁定；并内置系统时间回拨检测、护眼休息单调时钟防护与最近 20 条家长操作审计日志。
- **随时可学、护眼主题与离线 PWA**：首页与所有游戏页顶栏均提供紧凑快捷按钮（`🎓 小课堂`、`📚 手账`、`🌞 护眼明色 / 🌙 暗色` 全站主题切换）；学习弹窗打开时自动暂停游戏且不计入每日游玩时长。站点移除外部 Google Fonts 依赖并接入离线 PWA（`manifest.webmanifest`、`sw.js`、`src/icon.svg`），可添加到手机主屏幕离线畅玩。
- **家长控制中心**：可通过大厅右上角「家长设置」或锁定界面「家长解锁」进入（支持设置 4 位家长 PIN），可修改各项时长、闯关范围/题数与答题奖励时长、预览图文题库、临时加时、查看近 7 天时长、语/数/英答题统计与家长操作日志，或关闭全站防沉迷总开关。

> 本站使用当前浏览器的 `localStorage`（`mini-games:guardian:v1`）保存时长、知识手账与设置。如果浏览器无法读取或保存记录，当前页面仍会在内存中计时并按时暂停。保存失败后，若原记录没有变化，下一次写入时会重试。未保存的更改仅在当前页面生效。

## 马戏跳火圈

复古 8-bit 红白机马戏团风格跳火圈。包含 5 大主题关卡（初入游乐场、烈焰火盆道、连环火圈阵、升降滑轮秀、终极马戏王）及后续无尽加演，支持开局选关、关卡倒计时以及面向初学儿童的**「🎓 练习模式」**（冻结倒计时且碰撞不扣命，方便安心练习助跑起跳）。小丑骑着独轮车遵循物理抛物线惯性：助跑速度决定滞空水平跨度（宽火槽需要助跑起跳），短按小跳、长按高跳，起跳与落地带有缓冲与微尘反馈。障碍涵盖大火圈、高速钱袋小火圈、双连火圈、滑轮升降火圈与单/宽火盆。桌面端支持 `← / →`（或 `A / D`）来回骑行、`空格 / ↑ / W` 控制跳跃高度、`P` 暂停、`R` 重开；手机端提供支持多点触控的底部手柄按钮，并内置可开关的 WebAudio 8-bit 音效与背景音乐。最高分与通关记录保存在本机，禁用存储时仅在当前页面保留。

## 五子棋

支持人机对战（轻松、标准、高手三档电脑，默认执黑先行）与同机双人，黑先白后。支持 9×9、13×13、15×15 棋盘，提供可开关的「危险警报」（高亮对手冲四与活三威胁点）、「💡 提示」走法建议以及轻柔落子/获胜音效与静音开关。点击交叉点落子，或用 Tab 进入棋盘、方向键选点、回车或空格落子。横、竖、斜向连续五子及以上获胜，无禁手。满盘无人获胜则平局。同机双人每次悔一步，人机模式回到最近一次玩家落子局面；击败各档电脑的星级记录在本地。

## 黑白棋

黑方先行，横、竖、斜向夹住对方连续棋子才能落子，同时翻转所有被夹住的棋子。支持 **8×8 标准**（默认）与 **6×6 速战** 两种棋盘，以及同机双人和三档人机对战（`贪吃新手` / `稳健陪练` / `占角高手`，电脑执白）。落点提示默认显示可翻转枚数（`+N`），并提供「💡 占角提示」策略解析（解释角位不可被翻与避免踩星位/C 位的原理）。同机双人每次悔一步，人机模式回到最近一次由玩家决定的局面。切换模式或棋盘尺寸会重新开局。

## 数字滑块

选择 **6 步热身**、**3×3** 或 **4×4**。支持点击同行/同列数字**整排连推**、触屏手势滑动或方向键移动空格，按从左到右、从上到下的顺序排列数字，右下角留空即完成。绿色数字表示已在目标位置，内置分阶段复原教练（「先拼好第一行」）与「💡 提示」下一步推荐。撤销会退回一步并扣回该步，重来恢复本局初始布局，换一局重新打乱。最佳步数与星级保存在本机，禁用存储时仅在当前页面保留。

## Development

Use Node.js 22 (matching CI); no npm dependencies or installation step are needed.
For a local HTTP preview, use Python 3 from the repository root:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local homepage](http://127.0.0.1:8000/) or
[a game](http://127.0.0.1:8000/games/2048/).
Current sources live in `games/`; `v1/` is a published historical snapshot and is not
synchronized with current game changes.

```bash
# One game's rules and helpers
node --test games/2048/tests/*.test.js

# All current games and site tooling (also run by CI)
node --test games/*/tests/*.test.js scripts/tests/*.test.js

# Check or synchronize inline sidebar links across all current games
node scripts/sync-game-nav.js --check

# Package the site, then validate its local links and the Online catalog above
node scripts/build-site.js
node scripts/check-site.js

# Preview the packaged site locally
python3 -m http.server 8000 --bind 127.0.0.1 --directory _site
```

The build recreates `_site/` from current sources without rewriting them. It keeps
`games/`, `src/`, `v1/`, `manifest.webmanifest`, and `sw.js` in place, excluding tests and `.pen` design files.
The link check resolves static HTML `href`/`src` attributes under the production
`/games/` base path, checks every current game's homepage/README entry, and includes
legacy HTML pages. It does not execute browser JavaScript or check remote services.

| Change | Verification |
| --- | --- |
| Documentation | Check affected paths, links, and commands; no game tests needed for prose-only edits |
| One game's rules or helpers | Run that game's tests; cover behavior and edge cases changed by the task |
| UI or styles | Inspect the affected desktop/mobile layout and interaction in a browser |
| Shared resources, navigation, or deployment | Run the full current test suite, build, and check the site; inspect affected UI when applicable |
| Historical `v1/` runtime | Run the affected legacy game's tests explicitly |

After relevant checks pass, repeat or broaden verification only for new changes,
failures, or unresolved concerns. Node tests and static link checks do not establish
that browser interactions work.

Pull requests run validation only. Pushes to `main` and manual workflow runs deploy
the validated artifact through GitHub Pages. The repository's Pages source should
be **GitHub Actions**. The project base `/games/` plus the source directory `games/`
produces published game routes such as `/games/games/2048/`.

For historical layout experiments only, `node scripts/preview-v1-migration.js`
recreates `_migration-preview/` using `v1` game content. Serve that directory with
the same Python command if needed. It is separate from normal builds and deployment;
review any generated changes before copying them into current sources.

- [Project guidance](AGENTS.md)
- [Architecture and deployment](docs/project-functional-architecture.md)
- [Historical plans and future plan format](docs/plans/README.md)

## Children’s puzzle rollout and browser checks

The collection includes 10 children's puzzles and junior modes for Memory, Simon, and Sokoban, all merged on `main` and published with the site. See the [implementation record](docs/plans/2026-09-30-kids-puzzles/IMPLEMENTATION.md) for historical scope, staged commits, and verification.

Optional browser regression checks use an externally available Playwright installation and Chromium; they are separate from the dependency-free Node tests and are not loaded by CI's test glob. Start the HTTP server above, then run:

```bash
# Set PLAYWRIGHT_MODULE_PATH only if Playwright is outside normal Node resolution.
PLAYWRIGHT_MODULE_PATH=/absolute/path/to/playwright KIDS_BASE_URL=http://127.0.0.1:8000 node scripts/check-kids-browser.cjs
# A single game can be checked by adding its directory name:
PLAYWRIGHT_MODULE_PATH=/absolute/path/to/playwright KIDS_BASE_URL=http://127.0.0.1:8000 node scripts/check-kids-browser.cjs sudoku
```

The runner checks 1440px, 390px, and 320px viewports, game interactions, touch controls, navigation, storage failures and screenshots. `KIDS_SCREENSHOT_DIR` selects an output directory; the default is a disposable `kids-game-screenshots` folder under the system temporary directory. To check a preview hosted under the Pages project prefix, set `KIDS_BASE_URL` to that server's `/games` URL. No runtime dependencies or deployment changes are required.

The optional library browser checks cover favorites, progress, Reversi, Gomoku, daily nonograms, chess review, touch flagging, maze-to-robot navigation, speed changes and blocked storage. With the same local HTTP server and external Playwright setup, run the following command.

```bash
PLAYWRIGHT_MODULE_PATH=/absolute/path/to/playwright GAMES_BASE_URL=http://127.0.0.1:8000 node scripts/check-library-browser.cjs
```

## Skyfall · 荒地疾行 · 十岛空降

3D 海岛空降与科学探索街机。涵盖 10 座主题岛屿、600 层摩天高塔与四季昼夜气象系统，内置 **10 项循序渐进的「十岛科考任务」**（结合心算加减乘除计算目标电梯楼层、8 方位指南针跨岛航行、四季昼夜声学观察与 `9.81 m/s²` 抛物线黄金投篮实验）及实时气象/防灾科普提示。支持 [10 分钟少儿科考版](https://couplelabs.github.io/games/games/skyfall/?mode=kids)、[30 秒闪电版](https://couplelabs.github.io/games/games/skyfall/?mode=quick) 与默认自由长局版；默认勾选「护航无限生命」，并完整接入全站防沉迷护眼暂停（`guardian:pause` / `guardian:resume`）与全站课前趣味闯关门禁（支持家长切换为仅限街机）。

- 点击「直接上岛」立即在日光岛开启飞行、跨岛穿梭与四季气象控制；点击「登机跳伞」体验完整航线（`K` 快进、`L` 跳伞、`O` 开伞，落地开始计时）。
- 走进房屋可使用电梯面板（输入 1–600 层），结合上方科考任务心算算式直达目标楼层并收集楼层专属补给。
- `M` 切换目标岛屿（左下角指南针实时显示八方位与距离），`G` 穿梭、`F` 展开飞行翼起降；`Z` 切换四季、`V` 切换天气、`N` 切换昼夜（夜晚守卫进入睡眠，附近换枪或开火会惊醒它们）、`X` 体验自然灾害与避险知识。
- `WASD` / 方向键移动，`Shift` 冲刺，`C` 跳跃，鼠标瞄准与右键拖动转向（触屏端提供虚拟方向盘与动作键）；`E` 一键拾取空投装备，`J` 换枪、`H` 手雷、`B` 黄金篮球、`Q` 呼叫空投、`I` 查看背包、`T` 海滩打碟、`P` 暂停；顶部支持一键静音（`🔊 音效 / 🔇 静音`）与「保存画面」导出当前画布 PNG。

## 2048

### Goal

Merge tiles to experience powers of two (`2¹` through `2¹¹ = 2048`), showing live doubling equations (e.g. `16 + 16 = 32 (2⁵)`) and "大数守角" corner-locking strategy tips.

### Controls

- Keyboard: `Arrow Keys` or `W / A / S / D`
- Mobile: swipe up/down/left/right (`touch-action: none`)
- Up to `3` tactical undos (`思考悔棋`) per game

### Rules

- The board is `4 x 4`.
- Every valid move slides tiles in one direction; matching tiles merge once per move and double in value.
- Milestone celebrations trigger at `128`, `256`, `512`, `1024`, and `2048`.
- Win when `2048` appears (choose 继续挑战 to keep playing or 再来一局 to restart); lose when no valid moves remain.

## Snake

### Goal

Grow the snake across three modes: **经典模式** (default), **口算觅食** (solve the mental-math prompt and eat the matching number fruit while avoiding decoys), and **倍数顺数** (count multiples `2→4→6…` or `3→6→9…` in order).

### Controls

- Keyboard: `Arrow Keys` or `W / A / S / D`; `Space` starts, pauses, or resumes
- Mobile: touch swipe on the board or on-screen direction buttons
- Optional `🛡 穿墙保护` wrap-around toggle for younger players

### Rules

- The board is `16 x 16` with a 2-step turn buffer preventing accidental same-tick 180-degree self-collisions.
- Slow, standard and fast use `200`, `130` and `90` ms per step, each tracking its own local best score.
- Filling the entire board wins (`满分通关`).

## Breakout

### Goal

Break every brick matching the stage's math rule across 8 progressive Canvas stages (all bricks, even numbers, odd numbers, multiples of 5/3/4/6, and numbers greater than 50).

### Controls

- Keyboard: `Arrow Left / Arrow Right` or `A / D` to move paddle; `Space` to launch or pause
- Mouse/touch: drag directly on the canvas (tap during serve to launch) or hold on-screen `← 左移` / `右移 →` buttons
- Toggle audio (`🔊 声音开` / `🔇 声音关`) and switch unlocked stages from the level grid

### Rules

- Continuous Canvas physics (`1/120 s` fixed step): hitting near the paddle edges sends the ball at a steeper angle (up to `±60°`), displayed as live bounce angle feedback.
- Hitting a brick that matches the rule breaks it for `+10` score; hitting a non-matching brick flashes red and explains why (e.g. remainder on division).
- Clearing all matching bricks wins the stage and awards 1–3 stars saved locally (`mini-games:breakout:stars:v1`) and reported to portal progress; losing all 3 lives ends the round.

## Codebreaker

### Goal

Crack the hidden gem-and-digit secret across three tiers (`3 位不重复`, `4 位不重复`, `4 位可重复`).

### Controls

- Keyboard: digits `0-5`, `Arrow Left / Right` or click any slot to edit in place, `Backspace`, and `Enter`
- Elimination scratchpad (`排除草稿板`): tap candidate gems to cross out ruled-out digits
- `💡 推理提示` uses candidate-set elimination to explain a guaranteed deduction

### Rules

- Each guess returns `●` exact matches (right gem and position) and `○` misplaced matches.
- Win by matching all positions before attempts run out; remaining candidates and secret are shown at round end.

## Lights Out

### Goal

Turn off every glowing node across `3×3`, `4×4`, or `5×5` grids while learning parity and order-independence ("pressing twice cancels out").

### Controls

- Click/tap any cell to toggle its cross neighborhood (hover/focus previews the affected 5-cell cross)
- `💡 最优提示` computes an exact minimum-step solution over GF(2), plus `撤销`, `重玩本局`, and `换一题`

### Rules

- Toggling a cell flips that cell plus its orthogonal neighbors; puzzles are guaranteed solvable and non-trivial.
- Win when the whole grid is dark, earning 1–3 stars against the exact optimal step count.

## Pong

### Goal

Beat the CPU or a same-device partner to `7` points by aiming bounce angles with your paddle.

### Controls

- Mode selector: `人机对战` (`轻松` / `标准` / `高手`) or `同机双人`
- Keyboard: in AI mode, `Arrow Up / Arrow Down` or `W / S` moves the left paddle; in Duo mode, `W / S` moves left and `Arrow Up / Arrow Down` moves right; `Space` starts or pauses
- Mouse/touch: drag vertically on the canvas (in Duo mode, left half controls left paddle and right half controls right paddle), or hold on-screen `↑ 上移` / `↓ 下移` buttons; toggle audio with `🔊 声音开` / `🔇 声音关`

### Rules

- Continuous Canvas physics (`1/120 s` fixed step): hitting farther from the paddle center produces a steeper rebound angle (up to `±55°`), briefly displaying a dotted predicted bounce path and rebound angle.
- Wall bounces follow equal incidence/reflection angles; ball speed ramps slightly on each rally hit.
- First side to `7` points wins; beaten AI difficulty stars are saved locally (`mini-games:pong:ai-wins:v1`) and reported to portal progress.

## Hackerword

### Goal

Spell the hidden 3-, 4-, 5-letter Grade 2–3 English word (72 words across three lengths) or 6-letter Cambridge KET vocabulary word (`🎓 KET 6字母`, 20 words; 92 words total) in six attempts.

### Controls

- On-screen QWERTY soft keyboard (`提交` / `删除`) with live color state tracking, or physical keyboard (`A-Z`, `Backspace`, `Enter`)
- Switch word length (`3 字母` / `4 字母` / `5 字母` / `🎓 KET 6字母`), toggle Chinese + Emoji clues, and use `🔊 读一读` after a round finishes (speech depends on browser `speechSynthesis` support); KET mistakes from Guardian quizzes are prioritized automatically

### Rules

- Green tiles (`绿`) are exact letter positions.
- Amber tiles (`黄`) are letters present elsewhere in the word.
- Gray tiles (`灰`) are letters not in the word.
- The answer with its Chinese meaning and Emoji is revealed after win or loss; learned words are counted locally and reported to portal progress.

## Invaders

### Goal

Solve 10 mental-math questions per stage across 7 arithmetic levels (`20 以内加法`, `20 以内减法`, `100 以内加减`, `乘法口诀 2～5`, `乘法口诀 6～9`, `口诀除法`, `混合挑战`) and shoot down the UFO carrying the right answer before any UFO crosses the red danger line.

### Controls

- Keyboard: `Arrow Left / Arrow Right` or `A / D` to steer; `Space` to start or fire (`Arrow Up` / `W` also fires, `P` pauses)
- Mouse/touch: tap or drag on the canvas to aim and shoot, or hold on-screen `← 左移`, `发射`, `右移 →` buttons
- Toggle audio (`🔊 声音开` / `🔇 声音关`) and choose unlocked levels from the level grid

### Rules

- Continuous Canvas physics (`1/120 s` fixed step) with 10 waves per stage and streak bonus scoring.
- Hitting the right UFO clears the wave; hitting a wrong UFO removes it, shows the inequality explanation (`≠`), and drops remaining UFOs faster.
- Letting a UFO cross the red danger line costs 1 life (3 lives total); finishing all 10 waves awards 1–3 stars saved locally (`mini-games:invaders:stars:v1`) and reported to portal progress.

## Sokoban

Push every box onto a target using arrow keys, WASD, touch swipes, clicking adjacent cells, or direction buttons. New players default to Children's mode (12 verified levels with one or two boxes, undo, corner and `2×2` deadlock explanations, 1–3 star step ratings, and hints calculated from the current position). Classic mode retains the three original levels and its every-box-on-a-target completion rule. Hints use bounded, cancellable local search; if no hint is available, undo or restart. Mode and completed children's levels are saved locally.

## Tic Tac Toe

### Goal

Get three of your marks in a row.

### Controls

- Click a cell to place mark; switch between 人机对战 (`轻松`/`标准`/`高手`) and 同机双人, or between 经典 and 消失井字棋
- Use `💡 提示` for win/block/fork/position hints, `重新开始` for a new round, and the sound toggle for gentle WebAudio feedback

### Rules

- Board size is `3 x 3`; human plays `X` first in AI mode.
- Classic mode: first player to connect 3 wins, full board without winner is a draw.
- Vanishing mode (`消失井字棋`): each player keeps at most 3 marks; placing a 4th removes their oldest mark (indicated with a dashed faded preview), so rounds never end in a draw.
- `X` and `O` use distinct colors and the winning 3-in-a-row line is highlighted; beaten AI levels are saved locally.

## Minesweeper

### Goal

Reveal all safe cells without detonating mines across `经典 9×9` (10 mines, default), `儿童 6×6` (4 mines + 2 shields), or `进阶 12×12` (20 mines).

### Controls

- Select `揭开` or `插旗` (new games start in reveal mode); right click toggles a flag in either mode
- Tap an already-revealed number whose surrounding flags match its count (`chordCell`) to quick-open remaining neighbors
- Click `💡 逻辑提示` to highlight and explain a guaranteed safe cell or mine using single-clue or subset deduction

### Rules

- The first revealed cell and its 8 neighbors are guaranteed safe (`safeFirstClick`), and numbers `1–8` use classic color coding.
- `🛡 防爆护盾` (2 in `儿童 6×6`, 1 in `经典 9×9`) absorbs an accidental mine click by auto-flagging it instead of ending the game immediately.
- Revealing all safe cells wins and awards stars.

## Memory Match

Choose cross-modal educational decks (**英语单词 ↔ 中文**, **乘法算式 ↔ 得数**, **偏旁部首 ↔ 合体汉字**, **可爱动物**) or classic 8-pair letter play across 2-, 4-, 6-, and 8-pair sizes, plus **单人挑战** or **双人亲子同机 PK** ("翻对继续翻"). Children's decks stay visible for 1.2 seconds after a mismatch; classic play retains a 0.5-second delay. Covered cards never expose their answers to screen readers.

## Connect Four

### Goal

Drop discs and connect `4` in a row before your opponent.

### Controls

- Click any column cell to drop a disc; switch between 人机对战 (`轻松`/`标准`/`高手`, human plays Red first) and 同机双人
- Use `悔棋` to undo (rewinds to human turn in AI mode), `💡 提示` for win/block/safe column advice, `重新开始` for a new match, and the sound toggle for gentle WebAudio feedback

### Rules

- Board size is `7 x 6`.
- Discs fall to the lowest empty slot in a column.
- Connect 4 horizontally, vertically, or diagonally to win (winning 4 discs are highlighted).
- Full board with no winner is a draw; beaten AI levels are saved locally.

## Hangman

### Goal

Guess the hidden elementary English word (91 Grade 2–3 words across 8 topics + 20 `🎓 KET高频` words, 111 total) before all balloons pop.

### Controls

- Keyboard: `A-Z` or on-screen letter keyboard
- Choose difficulty: `轻松` (3–4 letters, 8 balloons, first letter revealed, clue shown), `标准` (all lengths, 6 balloons, clue shown), `挑战` (5+ letters, 6 balloons, optional `💡 看提示` spending 1 balloon), or `🎓 KET高频` (20 Cambridge KET words, 7 balloons, clue & audio enabled, prioritizing Guardian KET mistake words)
- Use `🔊 读一读` to hear pronunciation (always enabled in `轻松` and `🎓 KET高频`, enabled after round end otherwise; depends on browser `speechSynthesis` support)

### Rules

- Repeated guesses are ignored; correct guesses reveal all matching letters.
- Wrong guesses pop one balloon (`🎈` → `💥`); reach `0` balloons and the answer with Chinese meaning is revealed.
- Learned words are tracked locally (`已学会 N / 111 个单词`) and reported to portal progress.

## Simon

Repeat the growing musical sequence (`Do-Mi-Sol-Do'` WebAudio notes) using the four shape/color pads or `G/R/Y/B` keys. Supports **正序跟奏** and **🔄 倒序反奏** (reverse working-memory challenge: play the melody back from last note to first!), with `6 / 8 / 10` note goals in children's mode (one-second beat, replay and retry allowed) alongside classic endless mode. Restarting, switching modes, or triggering `guardian:pause` cancels active playback timers cleanly.

## Chess Arena

### Modes

- Local PvP (same-device two-player)
- Human vs AI (4 depth tiers: `1 启蒙新手` with friendly variety for children, `2 快`, `3 平衡`, `4 更强`)
- Puzzle Challenge (15 unique tactical checkmate puzzles: 5 each in `一步杀`, `两步杀`, `三步杀`)
- Classic Game Lessons (annotated move playback, categorized by chapter)

### Controls

- Click a piece, then click a highlighted target square to move
- `悔棋` rewinds the last move in PvP (or the last human+AI pair in AI mode); `🛡 受攻提醒` highlights friendly pieces currently under opponent attack
- `重置当前模式` restarts the current mode outside review
- Select a move in 着法记录 or use 复盘本局 to inspect the current PvP or AI game. Step through the moves, jump to the start or end, and select 返回实战 to resume the untouched live game.
- `复制 FEN` copies the displayed position, including the selected review step

### Notes

- Bundles a local `chess.js` browser build for legal moves, check/checkmate and notation
- Pawn promotion supports piece selection (`Q / R / B / N`)
- Puzzle mode includes progressive hints, scoring, stars/grades, local persistence, and portal progress reporting
- Lesson mode tracks local study progress and supports chapter filtering (including Capablanca / Fischer / Kasparov teaching fragments)


## Xiangqi

### Modes and controls

- Local two-player games, human vs AI (`简单` / `中等` / `困难`), and **经典残局闯关** (6 classic endgames: 重炮轰门、马后神炮、白脸将杀、铁门栓杀、双车错杀、卧槽立马)
- Standard SVG palace diagonal lines (`九宫米字斜线`), last-move and king-in-check highlights, **`💡 招法提示`**, and a live coaching banner that explains piece rules and active obstructions (`蹩马腿` / `塞象眼` / `过河兵` / `炮架`)
- Choose your side, undo moves, or restart from the control panel; choosing Black in human-vs-AI mode flips the board so your pieces stay at the bottom

The rules engine handles legal moves and endgame detection. Repeated-position
adjudication approximates common perpetual-check/chase cases; ambiguous repetitions
fall back to a draw.

## 迷宫寻路

共 26 关（基础 18 关 + 探险 8 关含钥匙大门 `🔑/🚪`、必收胡萝卜 `*` 与冰川滑道 `🧊`）及每日种子迷宫，支持点击通道直行、拖拽行走、最短路星级、撤销与提示。过关后可一键进入机器人送快递练习编程。

## 图形规律

共 40 道规律推理题（基础 24 关已移除周期剧透换行 + 进阶 16 关涵盖递增数列、乘法序列、方向旋转与 3×3 九宫格矩阵推理），配备两步苏格拉底式提示。

## 四宫格数独

从 24 道 4×4 动物/数字四宫格启蒙，进阶到 12 道 6×6 六宫格与 8 道 9×9 标准数独（共 44 关），支持「✏️ 笔记」候选数标记、同行同列同宫高亮与两步苏格拉底推理提示。

## 七巧板

共 18 个几何剪影目标（经典 12 关 + 进阶剪影 6 关）与自由创意画板，支持 `pointermove` 实时跟手拖动、磁吸对齐、边缘旋转自动防越界与三档轮廓辅助难度。

## 小车解堵

共 24 关华容道车库挑战（基础 18 关 + 进阶 6 关），采用一体化卡通车身图层与跟手防穿模滑动，实时对比最优步数评定 1–3 星。

## 对称画画

共 26 幅命名像素画（基础镜面对称 18 关 + 四象限双轴对称与 180° 中心旋转对称 8 关），支持按住连续涂色与一键检查。

## 凑十配对

升级为五档数感配对（凑 5、凑 10、凑 20、凑 100 如 `37+63`、以及表内乘法口诀配对如 `6×7 ↔ 42`），支持取消已选卡片与真实算式正误反馈。

## 接通水管

共 24 关（单线 18 关 + 5×5 三通/十字分流多花朵管网 6 关），支持实时蓝色通水预览、红色漏口标记与精准旋转提示。

## 机器人送快递

共 26 关图形化编程（基础与循环 18 关 + 循环与**子程序「函数 F1」**收集星星挑战 8 关），支持 `1×/2×` 调速、单步调试与按积木精简度评定 1–3 星。

## 看数字画图

涵盖 5×5（20 幅）、7×7（8 幅）与 10×10（6 幅）共 34 幅命名逻辑像素画，支持按住连续涂格/标叉与已完成行列线索自动置灰。每日一题按 UTC 零点轮换，当天完成标记与普通关卡进度分开保存。
