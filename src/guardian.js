/* global GuardianCore */
(function (root) {
  'use strict';

  if (!root.GuardianCore || typeof document === 'undefined') return;
  const Core = root.GuardianCore;

  const gameScript = document.querySelector('script[data-game]');
  const gameId = gameScript ? gameScript.dataset.game : 'portal';
  const isGamePage = gameId !== 'portal';
  const guardianScript = document.currentScript || document.querySelector('script[src$="src/guardian.js"]');
  const portalHref = guardianScript && guardianScript.getAttribute('src')
    ? guardianScript.getAttribute('src').replace(/src\/guardian\.js(?:\?.*)?$/, 'index.html')
    : '../../index.html';
  const tabId = 'tab-' + Math.random().toString(36).slice(2, 10);

  let memData = Core.normalize(null, Date.now());
  let storageAvailable = true;
  let lastStoredRaw;
  const storageWarning = '浏览器暂时无法保存，计时和更改仅在本页生效。';
  let lastInputAt = Date.now();
  let lastTickAt = Date.now();
  let pillDismissed = false;
  let isLocked = false;
  let currentStatus = 'ok';
  let currentGate = null;
  let parentAuthed = false;
  let curfewBypassUntil = 0;

  function readData(now) {
    // A readable but stale snapshot must not undo a failed write.
    if (storageAvailable) {
      try {
        const raw = root.localStorage.getItem(Core.STORAGE_KEY);
        memData = Core.normalize(raw ? JSON.parse(raw) : null, now);
        lastStoredRaw = raw;
        return memData;
      } catch {
        storageAvailable = false;
      }
    }
    memData = Core.normalize(memData, now);
    return memData;
  }

  function writeData(next) {
    memData = next;
    try {
      // Retry only against the known snapshot, never overwrite another tab's updates.
      if (!storageAvailable && root.localStorage.getItem(Core.STORAGE_KEY) !== lastStoredRaw) {
        return false;
      }
      const raw = JSON.stringify(next);
      root.localStorage.setItem(Core.STORAGE_KEY, raw);
      lastStoredRaw = raw;
      storageAvailable = true;
      return true;
    } catch {
      storageAvailable = false;
      return false;
    }
  }

  function acquireOrRenewLease(now) {
    if (document.visibilityState !== 'visible') return false;
    if (!storageAvailable) return true;
    try {
      const raw = root.localStorage.getItem(Core.LEASE_KEY);
      const lease = raw ? JSON.parse(raw) : null;
      if (lease && lease.tab !== tabId && lease.until > now) {
        return false;
      }
      root.localStorage.setItem(Core.LEASE_KEY, JSON.stringify({ tab: tabId, until: now + 3000 }));
      return true;
    } catch {
      return true;
    }
  }

  function releaseLease() {
    if (!storageAvailable) return;
    try {
      const raw = root.localStorage.getItem(Core.LEASE_KEY);
      const lease = raw ? JSON.parse(raw) : null;
      if (lease && lease.tab === tabId) {
        root.localStorage.removeItem(Core.LEASE_KEY);
      }
    } catch {
      // Ignore storage errors on unload.
    }
  }

  function formatMinutes(ms) {
    return Math.max(1, Math.ceil(ms / 60000));
  }

  function formatCountdown(ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function effectiveEval(data, now) {
    const ev = Core.evaluate(data, now, gameId);
    if (ev.status === 'curfew' && now < curfewBypassUntil) {
      // Parent temporarily allowed play during curfew for this page session.
      const copy = { ...data, settings: { ...data.settings, curfewStart: '00:00', curfewEnd: '00:00' } };
      return Core.evaluate(copy, now, gameId);
    }
    return ev;
  }

  // Inject warm kid-friendly guardian CSS (kept self-contained, no extra CSS file).
  const styleEl = document.createElement('style');
  styleEl.textContent = `
    #guardian-pill {
      position: fixed;
      top: 12px;
      right: 12px;
      z-index: 2147483000;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      border-radius: 999px;
      background: #fff7e6;
      color: #4a3419;
      border: 2px solid #f5b963;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
      font: 600 13px/1.3 -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
    }
    #guardian-pill[hidden] { display: none !important; }
    #guardian-pill button {
      all: unset;
      cursor: pointer;
      padding: 2px 6px;
      border-radius: 999px;
      background: #f5dfb8;
      color: #4a3419;
      font-size: 12px;
    }
    #guardian-overlay {
      position: fixed;
      inset: 0;
      z-index: 2147483000;
      display: grid;
      place-items: center;
      padding: 20px;
      background: rgba(254, 246, 232, 0.96);
      color: #3d2c1e;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
    }
    #guardian-overlay[hidden] { display: none !important; }
    .g-card {
      width: min(440px, 94vw);
      background: #ffffff;
      border: 2px solid #f2c98a;
      border-radius: 20px;
      padding: 26px 24px;
      text-align: center;
      box-shadow: 0 14px 40px rgba(105, 72, 31, 0.18);
    }
    .g-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      background: #fff1d6;
      color: #9c5a00;
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 10px;
    }
    .g-card h2 {
      margin: 0 0 10px;
      font-size: 22px;
      color: #2f2014;
    }
    .g-card p {
      margin: 0 0 14px;
      font-size: 14px;
      line-height: 1.65;
      color: #5c4632;
    }
    .g-breath {
      width: 96px;
      height: 96px;
      margin: 14px auto 16px;
      border-radius: 50%;
      background: radial-gradient(circle, #b7f0d4 0%, #58c996 70%);
      display: grid;
      place-items: center;
      color: #0f422b;
      font-weight: 700;
      font-size: 20px;
      font-variant-numeric: tabular-nums;
      animation: gBreath 6s ease-in-out infinite;
    }
    @keyframes gBreath {
      0%, 100% { transform: scale(0.92); opacity: 0.9; }
      50% { transform: scale(1.08); opacity: 1; }
    }
    .g-summary {
      background: #fffaf0;
      border: 1px solid #f0dec2;
      border-radius: 12px;
      padding: 10px 12px;
      margin: 0 0 16px;
      font-size: 13px;
      color: #5a432e;
    }
    .g-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px;
    }
    .g-btn {
      all: unset;
      box-sizing: border-box;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 40px;
      padding: 0 16px;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 600;
      background: #f4e6d0;
      color: #3d2c1e;
      border: 1px solid #dfcaa7;
    }
    .g-btn:focus-visible { outline: 3px solid #f59e0b; outline-offset: 2px; }
    .g-btn.g-primary {
      background: #2f9e6f;
      color: #ffffff;
      border-color: #25855c;
    }
    #guardian-dialog {
      margin: auto;
      padding: 0;
      border: 2px solid #e7c188;
      border-radius: 18px;
      background: #fffdf8;
      color: #352618;
      width: min(480px, 94vw);
      max-height: 88vh;
      overflow-y: auto;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
      z-index: 2147483001;
    }
    #guardian-dialog::backdrop {
      background: rgba(25, 18, 10, 0.55);
    }
    .gd-body {
      padding: 20px 22px;
    }
    .gd-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }
    .gd-head h2 { margin: 0; font-size: 19px; color: #2b1d12; }
    .gd-note { font-size: 12px; color: #6e5740; line-height: 1.5; margin: 0 0 12px; }
    .gd-error { font-size: 13px; color: #c62828; min-height: 18px; margin: 6px 0; }
    .gd-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 8px 0;
      border-bottom: 1px solid #f1e4cf;
      font-size: 14px;
    }
    .gd-row input[type="number"],
    .gd-row input[type="time"],
    .gd-row input[type="password"],
    .gd-row input[type="text"],
    .gd-gate input {
      padding: 6px 10px;
      border: 1px solid #d5bc97;
      border-radius: 8px;
      background: #ffffff;
      color: #2b1d12;
      font-size: 14px;
      width: 112px;
    }
    .gd-gate {
      background: #fff6e6;
      border: 1px solid #efd6ad;
      border-radius: 12px;
      padding: 14px;
      margin-bottom: 12px;
    }
    .gd-gate p { margin: 0 0 10px; font-size: 14px; color: #3d2c1e; }
    .gd-gate-line { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .gd-quick { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; }
    .gd-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
      font-size: 12px;
    }
    .gd-table th, .gd-table td {
      text-align: left;
      padding: 6px 8px;
      border-bottom: 1px solid #f0e3ce;
    }
    .gd-table th { color: #7a6045; font-weight: 600; }
    .gd-foot {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 14px;
    }
  `;

  let pillEl;
  let pillTextEl;
  let overlayEl;
  let dialogEl;

  function ensureDom() {
    if (pillEl) return;
    document.head.appendChild(styleEl);

    pillEl = document.createElement('div');
    pillEl.id = 'guardian-pill';
    pillEl.hidden = true;
    pillEl.setAttribute('role', 'status');
    pillTextEl = document.createElement('span');
    const closePillBtn = document.createElement('button');
    closePillBtn.type = 'button';
    closePillBtn.textContent = '收起';
    closePillBtn.setAttribute('aria-label', '收起提醒');
    closePillBtn.addEventListener('click', () => {
      pillDismissed = true;
      pillEl.hidden = true;
    });
    pillEl.append(pillTextEl, closePillBtn);

    overlayEl = document.createElement('div');
    overlayEl.id = 'guardian-overlay';
    overlayEl.hidden = true;
    overlayEl.setAttribute('role', 'dialog');
    overlayEl.setAttribute('aria-modal', 'true');
    overlayEl.setAttribute('aria-label', '护眼休息提醒');

    dialogEl = document.createElement('dialog');
    dialogEl.id = 'guardian-dialog';
    dialogEl.setAttribute('aria-label', '家长设置');

    document.body.append(pillEl, overlayEl, dialogEl);
  }

  function renderOverlay(data, ev, now) {
    ensureDom();
    const key = Core.localDateKey(now);
    const day = data.days[key] || { usedMs: 0, games: {} };
    const usedMin = Math.round(day.usedMs / 60000);
    const gameList = Object.entries(day.games || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([id, ms]) => `${id}（${Math.max(1, Math.round(ms / 60000))}分）`)
      .join('、');

    if (ev.status === 'break') {
      overlayEl.innerHTML = `
        <div class="g-card">
          <span class="g-badge">护眼休息时间</span>
          <h2>休息一下，眼睛看看远处</h2>
          <p>已经连续玩了一会儿啦，起身活动一下，看看 6 米外的远处，保护亮晶晶的眼睛。</p>
          <div class="g-breath" id="g-countdown">${formatCountdown(ev.breakRemainingMs)}</div>
          <div class="g-actions">
            <button type="button" class="g-btn" id="g-parent-open">家长解锁</button>
          </div>
        </div>`;
    } else if (ev.status === 'daily') {
      const graceBtn = ev.canGrace
        ? `<button type="button" class="g-btn g-primary" id="g-grace">打完这一关（+${data.settings.graceMinutes} 分钟）</button>`
        : '';
      overlayEl.innerHTML = `
        <div class="g-card">
          <span class="g-badge">今日时间到啦</span>
          <h2>今天的游戏时间用完啦</h2>
          <p>今天已经认真玩了 ${usedMin} 分钟，明天再继续挑战吧！</p>
          <div class="g-summary">今日游玩：${gameList || '刚刚完成探索'}</div>
          <div class="g-actions">
            ${graceBtn}
            <button type="button" class="g-btn" id="g-parent-open">家长解锁</button>
          </div>
        </div>`;
    } else if (ev.status === 'curfew') {
      overlayEl.innerHTML = `
        <div class="g-card">
          <span class="g-badge">游乐场打烊啦</span>
          <h2>晚安，明天再来玩吧</h2>
          <p>现在是晚间休息时段（${data.settings.curfewStart} – ${data.settings.curfewEnd}），早点睡觉身体棒、脑子更聪明哦。</p>
          <div class="g-actions">
            <button type="button" class="g-btn" id="g-parent-open">家长解锁</button>
          </div>
        </div>`;
    } else if (ev.status === 'puzzle_gate') {
      const need = Math.max(1, ev.puzzleGoal - ev.puzzlesSolved);
      overlayEl.innerHTML = `
        <div class="g-card">
          <span class="g-badge">先益智 · 后街机</span>
          <h2>先做 ${need} 道脑力小挑战吧！</h2>
          <p>家长开启了「先益智，后街机」模式（今日已完成 ${ev.puzzlesSolved}/${ev.puzzleGoal} 关）。先去通关数独、数织、图形规律、拼词或迷宫，街机游乐场就会自动解锁哦！</p>
          <div class="g-actions">
            <a class="g-btn g-primary" href="${portalHref}">去挑选益智游戏</a>
            <button type="button" class="g-btn" id="g-parent-open">家长设置</button>
          </div>
        </div>`;
    }

    const graceEl = overlayEl.querySelector('#g-grace');
    if (graceEl) {
      graceEl.addEventListener('click', () => {
        const fresh = readData(Date.now());
        writeData(Core.useGrace(fresh, Date.now()));
        refreshUi();
      });
    }
    const parentBtn = overlayEl.querySelector('#g-parent-open');
    if (parentBtn) {
      parentBtn.addEventListener('click', openParent);
    }
  }

  function updateCountdownOnly(ev) {
    const el = overlayEl && overlayEl.querySelector('#g-countdown');
    if (el && ev.status === 'break') {
      el.textContent = formatCountdown(ev.breakRemainingMs);
    }
  }

  function setLocked(locked) {
    if (locked === isLocked) return;
    isLocked = locked;
    if (locked) {
      window.dispatchEvent(new CustomEvent('guardian:pause'));
      const firstFocusable = overlayEl && overlayEl.querySelector('a[href], button:not([disabled])');
      if (firstFocusable) firstFocusable.focus();
    } else {
      window.dispatchEvent(new CustomEvent('guardian:resume'));
    }
  }

  // Capture-phase keyboard interceptor: ONLY active while locked (never swallows keys when unlocked).
  window.addEventListener('keydown', (event) => {
    if (!isLocked) return;
    const insideDialog = dialogEl && dialogEl.open && dialogEl.contains(event.target);
    if (insideDialog) return;

    const insideOverlay = overlayEl && !overlayEl.hidden && overlayEl.contains(event.target);
    if (insideOverlay && (event.key === 'Tab' || event.key === 'Enter' || event.key === ' ')) {
      if (event.key === 'Tab') {
        const focusables = [...overlayEl.querySelectorAll('a[href], button:not([disabled])')];
        if (focusables.length) {
          const idx = focusables.indexOf(document.activeElement);
          const nextIdx = event.shiftKey
            ? (idx <= 0 ? focusables.length - 1 : idx - 1)
            : (idx + 1) % focusables.length;
          event.preventDefault();
          focusables[nextIdx].focus();
        }
      }
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  function renderParentDialog() {
    ensureDom();
    const now = Date.now();
    const data = readData(now);
    const s = data.settings;

    if (!parentAuthed) {
      const hasPin = Boolean(s.pinHash && s.pinSalt);
      if (!hasPin && !currentGate) {
        currentGate = Core.makeGateQuestion();
      }
      const gatePrompt = hasPin
        ? '请输入 4 位家长密码（PIN）进入设置：'
        : `家长验证：请计算 ${currentGate.a} × ${currentGate.b} = ?`;
      const inputType = hasPin ? 'password' : 'number';
      const placeholder = hasPin ? '4 位数字' : '输入乘积';

      dialogEl.innerHTML = `
        <div class="gd-body">
          <div class="gd-head">
            <h2>家长设置与防沉迷</h2>
            <button type="button" class="g-btn" id="gd-close">关闭</button>
          </div>
          <p class="gd-note">本功能用于帮助 8 岁儿童合理安排护眼休息与每日时长。设置保存在当前浏览器本地存储中。</p>
          <div class="gd-gate">
            <p>${gatePrompt}</p>
            <div class="gd-gate-line">
              <input id="gd-auth-input" type="${inputType}" inputmode="numeric" placeholder="${placeholder}" autocomplete="off">
              <button type="button" class="g-btn g-primary" id="gd-auth-submit">验证进入</button>
            </div>
            <div class="gd-error" id="gd-auth-err" role="alert"></div>
          </div>
          ${hasPin ? '<p class="gd-note">忘记密码？可使用 <button type="button" class="g-btn" id="gd-forgot">乘法题重设</button></p>' : ''}
        </div>`;

      const inputEl = dialogEl.querySelector('#gd-auth-input');
      const errEl = dialogEl.querySelector('#gd-auth-err');
      const submitAuth = () => {
        const val = inputEl.value.trim();
        if (hasPin) {
          if (Core.checkPin(data, val)) {
            parentAuthed = true;
            renderParentDialog();
          } else {
            errEl.textContent = '密码不正确，请重试。';
          }
        } else if (Number(val) === currentGate.answer) {
          parentAuthed = true;
          currentGate = null;
          renderParentDialog();
        } else {
          errEl.textContent = '答案不对，请再算一次。';
        }
      };

      dialogEl.querySelector('#gd-auth-submit').addEventListener('click', submitAuth);
      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitAuth();
        }
      });
      dialogEl.querySelector('#gd-close').addEventListener('click', () => dialogEl.close());
      const forgotBtn = dialogEl.querySelector('#gd-forgot');
      if (forgotBtn) {
        forgotBtn.addEventListener('click', () => {
          currentGate = Core.makeGateQuestion();
          dialogEl.querySelector('.gd-gate p').textContent = `找回密码验证：请计算 ${currentGate.a} × ${currentGate.b} = ?`;
          inputEl.type = 'number';
          inputEl.placeholder = '输入乘积';
          inputEl.value = '';
          errEl.textContent = '';
          const oldBtn = dialogEl.querySelector('#gd-auth-submit');
          const newBtn = oldBtn.cloneNode(true);
          oldBtn.replaceWith(newBtn);
          newBtn.addEventListener('click', () => {
            if (Number(inputEl.value.trim()) === currentGate.answer) {
              writeData(Core.clearPin(readData(Date.now())));
              parentAuthed = true;
              currentGate = null;
              renderParentDialog();
            } else {
              errEl.textContent = '答案不对，请再算一次。';
            }
          });
        });
      }
      setTimeout(() => inputEl.focus(), 20);
      return;
    }

    const report = Core.weeklyReport(data, now);
    const rowsHtml = report.slice().reverse().map((r) => {
      const games = r.topGames.length
        ? r.topGames.map((g) => `${g.id} ${g.minutes}分`).join(' / ')
        : '—';
      return `<tr><td>${r.date}</td><td>${r.minutes} 分钟</td><td>${r.puzzlesSolved || 0} 关</td><td>${games}</td></tr>`;
    }).join('');

    dialogEl.innerHTML = `
      <div class="gd-body">
        <div class="gd-head">
          <h2>家长控制中心</h2>
          <button type="button" class="g-btn" id="gd-close">完成</button>
        </div>
        <p class="gd-error" id="gd-storage-warning" ${storageAvailable ? 'hidden' : ''}>${storageWarning}</p>
        <div class="gd-row">
          <label for="gd-enabled">启用全站防沉迷（取消勾选即关闭）</label>
          <input type="checkbox" id="gd-enabled" ${s.enabled ? 'checked' : ''}>
        </div>
        <div class="gd-row">
          <label for="gd-session">单次连续游玩提醒（分钟，5–60）</label>
          <input type="number" id="gd-session" min="5" max="60" value="${s.sessionMinutes}">
        </div>
        <div class="gd-row">
          <label for="gd-break">护眼休息时长（分钟，1–15）</label>
          <input type="number" id="gd-break" min="1" max="15" value="${s.breakMinutes}">
        </div>
        <div class="gd-row">
          <label for="gd-weekday">工作日每日上限（分钟，10–180）</label>
          <input type="number" id="gd-weekday" min="10" max="180" value="${s.weekdayMinutes}">
        </div>
        <div class="gd-row">
          <label for="gd-weekend">周末每日上限（分钟，10–180）</label>
          <input type="number" id="gd-weekend" min="10" max="180" value="${s.weekendMinutes}">
        </div>
        <div class="gd-row">
          <label for="gd-grace">收尾缓冲时长（分钟，0–5）</label>
          <input type="number" id="gd-grace" min="0" max="5" value="${s.graceMinutes}">
        </div>
        <div class="gd-row">
          <label for="gd-cstart">晚间宵禁开始</label>
          <input type="time" id="gd-cstart" value="${s.curfewStart}">
        </div>
        <div class="gd-row">
          <label for="gd-cend">晚间宵禁结束</label>
          <input type="time" id="gd-cend" value="${s.curfewEnd}">
        </div>
        <div class="gd-row">
          <label for="gd-puzzle-first">先益智后街机（先过益智关再解锁街机）</label>
          <input type="checkbox" id="gd-puzzle-first" ${s.puzzleFirstEnabled ? 'checked' : ''}>
        </div>
        <div class="gd-row">
          <label for="gd-puzzle-goal">每日解锁街机需过益智关数（1–5）</label>
          <input type="number" id="gd-puzzle-goal" min="1" max="5" value="${s.puzzleGoal || 2}">
        </div>
        <div class="gd-row">
          <label for="gd-pin">${s.pinHash ? '修改 4 位 PIN（留空不变）' : '设置 4 位家长 PIN（可选）'}</label>
          <input type="password" id="gd-pin" inputmode="numeric" maxlength="4" placeholder="4 位数字">
        </div>

        <div class="gd-quick">
          <button type="button" class="g-btn g-primary" id="gd-grant">今天 +10 分钟</button>
          <button type="button" class="g-btn" id="gd-end-break">结束当前休息</button>
          <button type="button" class="g-btn" id="gd-bypass-curfew">本次忽略宵禁(30分)</button>
          ${s.pinHash ? '<button type="button" class="g-btn" id="gd-reset-pin">清除 PIN</button>' : ''}
        </div>
        <div class="gd-error" id="gd-msg" role="status" style="color:#1b6e49;"></div>

        <h3 style="font-size:14px;margin:12px 0 4px;color:#3d2c1e;">最近 7 天游玩统计</h3>
        <table class="gd-table">
          <thead><tr><th>日期</th><th>总时长</th><th>益智</th><th>常玩游戏</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <div class="gd-foot">
          <button type="button" class="g-btn g-primary" id="gd-save">保存设置</button>
          <button type="button" class="g-btn" id="gd-done">关闭</button>
        </div>
      </div>`;

    const msgEl = dialogEl.querySelector('#gd-msg');
    function saveParentChange(updated, message) {
      const saved = writeData(updated);
      dialogEl.querySelector('#gd-storage-warning').hidden = saved;
      msgEl.style.color = saved ? '#1b6e49' : '#c62828';
      msgEl.textContent = saved ? message : '更改已在本页生效，未保存到浏览器。';
      refreshUi();
    }

    dialogEl.querySelector('#gd-save').addEventListener('click', () => {
      const nowSave = Date.now();
      let updated = readData(nowSave);
      updated = Core.normalize({
        ...updated,
        settings: {
          ...updated.settings,
          enabled: dialogEl.querySelector('#gd-enabled').checked,
          sessionMinutes: Number(dialogEl.querySelector('#gd-session').value),
          breakMinutes: Number(dialogEl.querySelector('#gd-break').value),
          weekdayMinutes: Number(dialogEl.querySelector('#gd-weekday').value),
          weekendMinutes: Number(dialogEl.querySelector('#gd-weekend').value),
          graceMinutes: Number(dialogEl.querySelector('#gd-grace').value),
          curfewStart: dialogEl.querySelector('#gd-cstart').value,
          curfewEnd: dialogEl.querySelector('#gd-cend').value,
          puzzleFirstEnabled: dialogEl.querySelector('#gd-puzzle-first').checked,
          puzzleGoal: Number(dialogEl.querySelector('#gd-puzzle-goal').value),
        },
      }, nowSave);

      const newPin = dialogEl.querySelector('#gd-pin').value.trim();
      if (newPin) {
        const withPin = Core.setPin(updated, newPin);
        if (!withPin) {
          msgEl.style.color = '#c62828';
          msgEl.textContent = 'PIN 必须是 4 位数字。';
          return;
        }
        updated = withPin;
      }

      saveParentChange(updated, '设置已保存。');
    });

    dialogEl.querySelector('#gd-grant').addEventListener('click', () => {
      const nowGrant = Date.now();
      saveParentChange(Core.parentGrant(readData(nowGrant), nowGrant, 10), '已为今天增加 10 分钟额度。');
    });

    dialogEl.querySelector('#gd-end-break').addEventListener('click', () => {
      saveParentChange(Core.endBreak(readData(Date.now())), '已结束当前护眼休息。');
    });

    dialogEl.querySelector('#gd-bypass-curfew').addEventListener('click', () => {
      const nowBypass = Date.now();
      curfewBypassUntil = nowBypass + 30 * 60000;
      saveParentChange(Core.bypassCurfew(readData(nowBypass), nowBypass, 30), '已全站临时放行宵禁 30 分钟。');
    });

    const resetPinBtn = dialogEl.querySelector('#gd-reset-pin');
    if (resetPinBtn) {
      resetPinBtn.addEventListener('click', () => {
        writeData(Core.clearPin(readData(Date.now())));
        renderParentDialog();
      });
    }

    const closeAll = () => dialogEl.close();
    dialogEl.querySelector('#gd-close').addEventListener('click', closeAll);
    dialogEl.querySelector('#gd-done').addEventListener('click', closeAll);
  }

  function openParent() {
    ensureDom();
    parentAuthed = false;
    currentGate = null;
    renderParentDialog();
    if (!dialogEl.open) {
      dialogEl.showModal();
    }
  }

  function refreshUi() {
    ensureDom();
    const now = Date.now();
    const data = readData(now);
    const ev = effectiveEval(data, now);
    const locked =
      ev.status === 'break' ||
      ev.status === 'daily' ||
      ev.status === 'curfew' ||
      ev.status === 'puzzle_gate';

    if (locked) {
      pillEl.hidden = true;
      if (overlayEl.hidden || currentStatus !== ev.status) {
        renderOverlay(data, ev, now);
        overlayEl.hidden = false;
      } else {
        updateCountdownOnly(ev);
      }
      setLocked(true);
    } else {
      overlayEl.hidden = true;
      setLocked(false);
      if (ev.status === 'warn' && !pillDismissed) {
        pillTextEl.textContent = ev.remainingSessionMs < ev.remainingDailyMs
          ? `再玩 ${formatMinutes(ev.remainingSessionMs)} 分钟就要休息啦`
          : `今天还能玩 ${formatMinutes(ev.remainingDailyMs)} 分钟`;
        pillEl.hidden = false;
      } else {
        pillEl.hidden = true;
      }
    }
    currentStatus = ev.status;
  }

  function loopTick() {
    const now = Date.now();
    const deltaMs = now - lastTickAt;
    lastTickAt = now;

    const data = readData(now);
    const preEval = effectiveEval(data, now);
    const preLocked =
      preEval.status === 'break' ||
      preEval.status === 'daily' ||
      preEval.status === 'curfew' ||
      preEval.status === 'puzzle_gate';

    if (isGamePage && !preLocked && document.visibilityState === 'visible') {
      const hasLease = acquireOrRenewLease(now);
      const active = now - lastInputAt < 60000;
      if (hasLease && active) {
        const updated = Core.tick(data, { now, deltaMs, gameId, active: true });
        writeData(updated);
      }
    }

    refreshUi();
  }

  function markInput() {
    lastInputAt = Date.now();
  }

  for (const evt of ['pointerdown', 'keydown', 'touchstart', 'wheel']) {
    window.addEventListener(evt, markInput, { passive: true });
  }

  document.addEventListener('visibilitychange', () => {
    lastTickAt = Date.now();
    if (document.visibilityState === 'hidden') {
      releaseLease();
    } else {
      refreshUi();
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === Core.STORAGE_KEY || event.key === null) {
      refreshUi();
    }
  });

  window.addEventListener('beforeunload', releaseLease);

  // Wire portal parent button if present
  const portalParentBtn = document.getElementById('guardian-parent');
  if (portalParentBtn) {
    portalParentBtn.hidden = false;
    portalParentBtn.addEventListener('click', openParent);
  }

  function recordSolve(solvedId = gameId) {
    const now = Date.now();
    const updated = Core.recordPuzzleSolve(readData(now), solvedId, now);
    writeData(updated);
    refreshUi();
    return updated;
  }

  window.addEventListener('library:solve', (event) => {
    const id = event && event.detail && event.detail.id ? event.detail.id : gameId;
    recordSolve(id);
  });

  root.Guardian = {
    status: () => effectiveEval(readData(Date.now()), Date.now()),
    today: () => {
      const now = Date.now();
      const d = readData(now);
      return d.days[Core.localDateKey(now)] || { usedMs: 0, puzzlesSolved: 0, solvedGames: [] };
    },
    recordSolve,
    openParent,
  };

  refreshUi();
  setInterval(loopTick, 1000);
})(globalThis);
