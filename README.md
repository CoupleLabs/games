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

The portal has 31 games. Search by Chinese or English name, combine a search with a category, or launch a random game from the current results. The children's filter includes 10 dedicated activities and three games with an optional children's mode. Six games support same-device two-player play. With JavaScript disabled the directory links remain available.

Open 游戏设置 (Game Settings) to choose the default category or turn recent history on or off. By default, the three most recently opened games are remembered in this browser, including visits via direct links. Turning history off clears this list without deleting individual game progress. Local storage is optional for these portal features.

Use the star beside a game to add or remove a favorite. 收藏 shows your favorites independently of recent history and can be set as the default category. Sudoku and children's Sokoban show completed levels and the last selected level when available. Opening a level starts from its initial layout. Classic Sokoban saves its own selected level and does not show a children's resume link.

- [GitHub product research](docs/research/README.md)
- [Game Settings and expansion plan](docplus/2026-12-12-game-settings-and-games.md)

## 防沉迷与家长设置

大厅及全部 31 款游戏页均内置轻量化防沉迷与护眼提醒（`src/guardian-core.js`、`src/guardian.js`），默认参数面向 8 岁儿童：

- **单次连续游玩**：15 分钟后进入 3 分钟护眼休息（20-20-20 远眺引导）。
- **每日上限**：工作日 30 分钟、周末 45 分钟，到点后提供 1 次 2 分钟收尾缓冲（「打完这一关」）。
- **晚间宵禁**：21:00 – 次日 07:30 暂停游玩。
- **家长控制中心**：可通过大厅右上角「家长设置」或锁定界面「家长解锁」进入（未设 PIN 时通过动态两位数乘法题验证，支持设置 4 位家长 PIN），可修改各项时长、临时加时、查看近 7 天统计，或关闭全站防沉迷总开关。

> 说明：本项目为纯静态站点，所有时长与设置保存在当前浏览器 `localStorage`（`mini-games:guardian:v1`）中；清除缓存或更换无痕模式会重置本地计时，禁用存储时退化为当前页面内存状态。

## 马戏跳火圈

复古 8-bit 红白机马戏团风格跳火圈。包含 5 大主题关卡（初入游乐场、烈焰火盆道、连环火圈阵、升降滑轮秀、终极马戏王）及后续无尽加演，支持开局选关与关卡倒计时。小丑骑着独轮车遵循物理抛物线惯性：助跑速度决定滞空水平跨度（宽火槽需要助跑起跳），短按小跳、长按高跳，起跳与落地带有缓冲与微尘反馈。障碍涵盖大火圈、高速钱袋小火圈、双连火圈、滑轮升降火圈与单/宽火盆。桌面端支持 `← / →`（或 `A / D`）来回骑行、`空格 / ↑ / W` 控制跳跃高度、`P` 暂停、`R` 重开；手机端提供支持多点触控的底部手柄按钮，并内置可开关的 WebAudio 8-bit 音效与背景音乐。最高分与通关记录保存在本机，禁用存储时仅在当前页面保留。

## 五子棋

支持人机对战（轻松、标准、高手三档电脑，默认执黑先行）与同机双人，黑先白后。支持 9×9、13×13、15×15 棋盘，提供可开关的「危险警报」（高亮对手冲四与活三威胁点）与「💡 提示」走法建议。点击交叉点落子，或用 Tab 进入棋盘、方向键选点、回车或空格落子。横、竖、斜向连续五子及以上获胜，无禁手。满盘无人获胜则平局。同机双人每次悔一步，人机模式回到最近一次玩家落子局面；击败各档电脑的星级记录在本地。

## 黑白棋

黑方先行，横、竖、斜向夹住对方连续棋子才能落子，同时翻转所有被夹住的棋子。一方不能落子时自动跳过，双方均无处可下时按棋子数量判胜负，同数为平局。支持同机双人和人机对战，电脑执白。可关闭落点提示。同机双人每次悔一步，人机模式回到最近一次由玩家决定的局面。切换模式会重新开局。

## 数字滑块

选择 3×3 或 4×4。点击与空格相邻的数字，或用方向键移动空格，按从左到右、从上到下的顺序排列数字，右下角留空即完成。绿色数字表示已在目标位置。撤销会退回一步并扣回该步，重来恢复本局初始布局，换一局重新打乱。两种尺寸分别在本机记录最佳步数，禁用存储时仅在当前页面保留。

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

# Package the site, then validate its local links and the Online catalog above
node scripts/build-site.js
node scripts/check-site.js

# Preview the packaged site locally
python3 -m http.server 8000 --bind 127.0.0.1 --directory _site
```

The build recreates `_site/` from current sources without rewriting them. It keeps
`games/`, `src/`, and `v1/` in place, excluding tests and `.pen` design files.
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

The collection now includes 10 new children's puzzles and junior modes for Memory, Simon, and Sokoban. See the [implementation record](docs/plans/2026-09-30-kids-puzzles/IMPLEMENTATION.md) for scope, staged commits, and verification. These features are implemented locally; an Online link alone does not mean this branch has been deployed.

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

## 2048

### Goal

Merge tiles and reach `2048` on the board.

### Controls

- Keyboard: `Arrow Keys` or `W / A / S / D`
- Mobile: swipe up/down/left/right

### Rules

- The board is `4 x 4`.
- Every valid move slides tiles in one direction.
- Tiles with the same number merge into one tile.
- A merged tile value is doubled (for example `2 + 2 = 4`).
- After each valid move, a new tile appears.

### Scoring

Your score increases by the value of merged tiles.

### Win / Lose

- Win when a `2048` tile appears (you can choose 继续挑战 to keep playing or 再来一局 to restart; input is locked while the overlay is open).
- Lose when no valid moves remain.

## Snake

### Goal

Eat food to grow while avoiding walls and your own body.

### Controls

- Keyboard: `Arrow Keys` or `W / A / S / D`
- Start, pause or resume with `Space`. A direction button or key can also start play.
- Mobile: on-screen direction buttons

### Rules

- The board is `16 x 16`.
- The snake moves one cell every tick, with a 2-step turn buffer so rapid turns do not trigger accidental 180-degree self-collisions.
- Eating food grows the snake by `1` and adds `1` score; filling the entire board wins the game (`满分通关`).
- The game ends when the snake hits a wall or itself.
- Slow, standard and fast use 200, 130 and 90 ms per step. Each has a separate local best score.
- Switching speeds resets to a ready board. Use 重新开局 or 再玩一次 to restart immediately.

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

Crack the hidden four-digit code before lockout.

### Controls

- Keyboard: digits `0-5`, `Backspace`, and `Enter`
- Mouse/touch: 6 color-coded digit buttons, `删除` (backspace), `提交猜测`, and `换一题`

### Rules

- Digits can repeat.
- Each guess returns `●` exact matches (right digit and position) and `○` present-but-wrong-position traces.
- You have `10` attempts.
- The secret is revealed after win or loss.

## Lights Out

### Goal

Turn off every glowing node on the grid.

### Controls

- Click/tap any cell to toggle it
- Use `撤销` to step back, `重玩本局` to restore the initial puzzle, or `换一题` for a new board

### Rules

- Toggling a cell flips that cell plus its orthogonal neighbors.
- The puzzle is generated from reversible moves and guarantees an unsolved starting board, so every grid is solvable.
- Win when the whole grid is dark.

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

Spell the hidden 3-, 4-, or 5-letter Grade 2–3 English word (72 words across three lengths) in six attempts.

### Controls

- On-screen QWERTY soft keyboard (`提交` / `删除`) with live color state tracking, or physical keyboard (`A-Z`, `Backspace`, `Enter`)
- Switch word length (`3 字母` / `4 字母` / `5 字母`), toggle Chinese + Emoji clues, and use `🔊 读一读` after a round finishes (speech depends on browser `speechSynthesis` support)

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

Push every box onto a target using arrow keys, WASD, or direction buttons. New players default to Children's mode (12 verified levels with one or two boxes, undo, corner warnings, and hints calculated from the current position). Classic mode retains the three original levels and its every-box-on-a-target completion rule. Hints use bounded, cancellable local search; if no hint is available, undo or restart. Mode and completed children's levels are saved locally.

## Tic Tac Toe

### Goal

Get three of your marks in a row.

### Controls

- Click a cell to place mark; switch between 人机对战 (`轻松`/`标准`/`高手`) and 同机双人, or between 经典 and 消失井字棋
- Use `💡 提示` for win/block/fork/position hints and `重新开始` for a new round

### Rules

- Board size is `3 x 3`; human plays `X` first in AI mode.
- Classic mode: first player to connect 3 wins, full board without winner is a draw.
- Vanishing mode (`消失井字棋`): each player keeps at most 3 marks; placing a 4th removes their oldest mark (indicated with a dashed faded preview), so rounds never end in a draw.
- `X` and `O` use distinct colors and the winning 3-in-a-row line is highlighted; beaten AI levels are saved locally.

## Minesweeper

### Goal

Reveal all safe cells without clicking a mine.

### Controls

- Select 揭开 to reveal with a click or tap, or 插旗 to place and remove flags. A new game starts in reveal mode.
- Right click toggles a flag in either mode.

### Rules

- Board size is `9 x 9` with `10` mines.
- The first revealed cell and its 8 surrounding neighbors are guaranteed safe (`safeFirstClick`), and revealed numbers `1–8` use classic color coding.
- Revealing a mine loses immediately.
- Revealing all safe cells wins.

## Memory Match

Choose classic 8-pair play or children's 2-, 4-, and 6-pair modes. Flip two cards to match all pairs. Children's cards use animal labels and stay visible for 1.2 seconds after a mismatch; classic play retains a 0.5-second delay. Restart or switch modes at any time. Preferences are saved locally; covered cards do not expose their answers to screen readers.

## Connect Four

### Goal

Drop discs and connect `4` in a row before your opponent.

### Controls

- Click any column cell to drop a disc; switch between 人机对战 (`轻松`/`标准`/`高手`, human plays Red first) and 同机双人
- Use `悔棋` to undo (rewinds to human turn in AI mode), `💡 提示` for win/block/safe column advice, or `重新开始` for a new match

### Rules

- Board size is `7 x 6`.
- Discs fall to the lowest empty slot in a column.
- Connect 4 horizontally, vertically, or diagonally to win (winning 4 discs are highlighted).
- Full board with no winner is a draw; beaten AI levels are saved locally.

## Hangman

### Goal

Guess the hidden elementary English word (91 Grade 2–3 words across 8 topics) before all balloons pop.

### Controls

- Keyboard: `A-Z` or on-screen letter keyboard
- Choose difficulty: `轻松` (3–4 letters, 8 balloons, first letter revealed, clue shown), `标准` (all lengths, 6 balloons, clue shown), or `挑战` (5+ letters, 6 balloons, optional `💡 看提示` spending 1 balloon)
- Use `🔊 读一读` to hear pronunciation (always enabled in `轻松`, enabled after round end otherwise; depends on browser `speechSynthesis` support)

### Rules

- Repeated guesses are ignored; correct guesses reveal all matching letters.
- Wrong guesses pop one balloon (`🎈` → `💥`); reach `0` balloons and the answer with Chinese meaning is revealed.
- Learned words are tracked locally (`已学会 N / 91 个单词`) and reported to portal progress.

## Simon

Repeat the growing sequence using the four shape/color pads or G/R/Y/B keys. Classic mode retains the original speed and ends on a mismatch. Children's mode uses a one-second beat, allows replay and retry of the same sequence, and finishes after six signals. Restarting or switching modes cancels all previous playback timers. Mode preference is saved locally.

## Chess Arena

### Modes

- Local PvP (same-device two-player)
- Human vs AI (alpha-beta search with selectable depth)
- Puzzle Challenge (`mate in 1`, `mate in 2`, `mate in 3`)
- Classic Game Lessons (annotated move playback, categorized by chapter)

### Controls

- Click a piece, then click a highlighted target square to move
- Use the controls to the left of the board on desktop or below the board on narrow screens to switch modes and manage puzzle/lesson progress
- `重置当前模式` restarts the current mode outside review
- Select a move in 着法记录 or use 复盘本局 to inspect the current PvP or AI game. Step through the moves, jump to the start or end, and select 返回实战 to resume the untouched live game. Review is unavailable while the computer is thinking or promotion is pending. Review history is limited to this page session.
- `复制 FEN` copies the displayed position, including the selected review step

### Notes

- Bundles a local `chess.js` browser build for legal moves, check/checkmate and notation
- Pawn promotion supports piece selection (`Q / R / B / N`)
- Puzzle mode includes progressive hints, scoring, stars/grades, and local progress persistence (`localStorage`)
- Lesson mode tracks local study progress and supports chapter filtering (including Capablanca / Fischer / Kasparov teaching fragments)


## Xiangqi

### Modes and controls

- Local two-player games or human vs AI with three difficulty levels
- Click a piece and a legal destination to move
- Choose your side, undo moves, or restart from the control panel; choosing Black in human-vs-AI mode flips the board so your pieces stay at the bottom

The rules engine handles legal moves and endgame detection. Repeated-position
adjudication approximates common perpetual-check/chase cases; ambiguous repetitions
fall back to a draw.

## 迷宫寻路

18 关方向与路线挑战，支持撤销和当前位置提示。过关后可自选进入机器人送快递第 1 关，练习先编排再移动。中文说明，支持鼠标、触摸和键盘，关卡进度保存在本地；无需账号。具体规则见游戏页面。

## 图形规律

24 道重复、缺项和双属性规律题。中文说明，支持鼠标、触摸和键盘，关卡进度保存在本地；无需账号。具体规则见游戏页面。

## 四宫格数独

24 道动物或数字数独，可解释提示与撤销。中文说明，支持鼠标、触摸和键盘，关卡进度保存在本地；无需账号。具体规则见游戏页面。

## 七巧板

12 个七块拼搭目标，拖动或按钮操作、旋转与翻面。中文说明，支持鼠标、触摸和键盘，关卡进度保存在本地；无需账号。具体规则见游戏页面。

## 小车解堵

18 关车辆规划，支持拖动、撤销与当前局面提示。中文说明，支持鼠标、触摸和键盘，关卡进度保存在本地；无需账号。具体规则见游戏页面。

## 对称画画

18 个水平与竖直镜像图案，涂格、擦除和撤销。中文说明，支持鼠标、触摸和键盘，关卡进度保存在本地；无需账号。具体规则见游戏页面。

## 凑十配对

凑 5 或凑 10，数量图与数字配对，没有倒计时。中文说明，支持鼠标、触摸和键盘，关卡进度保存在本地；无需账号。具体规则见游戏页面。

## 接通水管

18 关旋转管道与水流检查，支持漏口提示和撤销。中文说明，支持鼠标、触摸和键盘，关卡进度保存在本地；无需账号。具体规则见游戏页面。

## 机器人送快递

18 关图形指令，运行、单步和单层重复编程。中文说明，支持鼠标、触摸和键盘，关卡进度保存在本地；无需账号。具体规则见游戏页面。

## 看数字画图

20 道 5×5 数织，线索推理、涂格与标空。每日一题按 UTC 零点轮换，20 天一轮，可重复练习。当天完成标记与普通关卡进度分开保存。切换模式时保留本页内的棋盘，刷新后从题目初始状态开始。中文说明，支持鼠标、触摸和键盘，关卡进度保存在本地；无需账号。具体规则见游戏页面。
