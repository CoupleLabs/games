(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.GuardianQuiz = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SUBJECTS = Object.freeze([
    { id: 'math', label: '数学巧算·奥数', shortLabel: '数学', icon: '🧮' },
    { id: 'chinese', label: '语文故事·好句', shortLabel: '语文', icon: '📖' },
    { id: 'english', label: 'KET 趣味英语', shortLabel: 'KET 英语', icon: '🔤' },
  ]);

  const VALID_SUBJECTS = Object.freeze(['math', 'chinese', 'english']);

  function svgWrap(ariaLabel, bg, inner) {
    return (
      `<svg viewBox="0 0 320 140" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${ariaLabel}">` +
      `<rect x="2" y="2" width="316" height="136" rx="14" fill="${bg}" stroke="#e6cfa8" stroke-width="2"/>` +
      inner +
      `</svg>`
    );
  }

  const QUESTIONS = Object.freeze([
    // ==================== 1. 数学巧算·奥数 (15 题) ====================
    {
      id: 'math-make100',
      subject: 'math',
      category: '速算妙招 · 凑整百搬家法',
      title: '给 98 借 2 颗苹果凑成 100',
      svg: svgWrap('98加47借2凑100示意图', '#fff9ee',
        '<rect x="18" y="34" width="94" height="72" rx="12" fill="#ffe0b2" stroke="#f57c00" stroke-width="2"/>' +
        '<text x="65" y="66" text-anchor="middle" font-size="24" font-weight="800" fill="#bf360c">98</text>' +
        '<text x="65" y="92" text-anchor="middle" font-size="12" fill="#8d4900">还差 2 到 100</text>' +
        '<path d="M188 38 C160 12, 128 12, 102 34" fill="none" stroke="#2e7d32" stroke-width="3" stroke-dasharray="5 3"/>' +
        '<polygon points="100,36 109,34 105,26" fill="#2e7d32"/>' +
        '<circle cx="146" cy="20" r="13" fill="#43a047"/><text x="146" y="25" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">+2</text>' +
        '<rect x="146" y="42" width="76" height="64" rx="12" fill="#dcedc8" stroke="#558b2f" stroke-width="2"/>' +
        '<text x="184" y="69" text-anchor="middle" font-size="20" font-weight="800" fill="#33691e">47</text>' +
        '<text x="184" y="92" text-anchor="middle" font-size="12" fill="#33691e">= 2 + 45</text>' +
        '<text x="236" y="79" text-anchor="middle" font-size="20" font-weight="800" fill="#6d4c41">→</text>' +
        '<rect x="250" y="36" width="56" height="70" rx="12" fill="#fff3e0" stroke="#ef6c00" stroke-width="2"/>' +
        '<text x="278" y="66" text-anchor="middle" font-size="15" font-weight="800" fill="#e65100">100</text>' +
        '<text x="278" y="90" text-anchor="middle" font-size="14" font-weight="700" fill="#2e7d32">+45</text>'
      ),
      storyOrContext: '算术小达人遇到 98 + 47 时，从来不列竖式硬进位！看看左边的图：98 离整百 100 只差 2。',
      prompt: '用「借数凑整百」的巧算方法，98 + 47 等于多少？',
      options: ['135', '145', '147', '155'],
      answerIndex: 1,
      hint: '把 47 拆成 2 和 45，先把 2 借给 98 变成 100，再算 100 + 45！',
      explanation: '98 + 47 = (98 + 2) + (47 - 2) = 100 + 45 = 145。把接近 100 的数先凑整，一秒就能心算出来！',
      takeawayTitle: '速算口诀',
      takeawayText: '接近整百先找差（98 差 2），从旁借来凑成百，整百加余最省力！',
      speechText: '接近整百先找差，从旁借来凑成百。98加47等于多少？',
      speechLang: 'zh-CN',
    },
    {
      id: 'math-gauss10',
      subject: 'math',
      category: '速算妙招 · 首尾彩虹配对',
      title: '小高斯的彩虹握手速算',
      svg: svgWrap('1到10首尾彩虹配对示意图', '#f4fafe',
        '<path d="M32 92 C32 22, 288 22, 288 92" fill="none" stroke="#ef5350" stroke-width="2.5"/>' +
        '<path d="M60 92 C60 36, 260 36, 260 92" fill="none" stroke="#fb8c00" stroke-width="2.5"/>' +
        '<path d="M88 92 C88 50, 232 50, 232 92" fill="none" stroke="#fdd835" stroke-width="2.5"/>' +
        '<path d="M116 92 C116 64, 204 64, 204 92" fill="none" stroke="#43a047" stroke-width="2.5"/>' +
        '<path d="M144 92 C144 76, 176 76, 176 92" fill="none" stroke="#1e88e5" stroke-width="2.5"/>' +
        '<rect x="112" y="10" width="96" height="22" rx="11" fill="#1e88e5"/>' +
        '<text x="160" y="25" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">每对握手都 = 11</text>' +
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n, i) => {
          const cx = 32 + i * 28.4;
          return `<circle cx="${cx}" cy="104" r="12" fill="#fff" stroke="#1976d2" stroke-width="2"/>` +
            `<text x="${cx}" y="108" text-anchor="middle" font-size="12" font-weight="700" fill="#0d47a1">${n}</text>`;
        }).join('')
      ),
      storyOrContext: '数学王子高斯小时候发现：算 1 + 2 + 3 + … + 10 时，让第 1 个数和最后 1 个数“彩虹握手”，每对的和都一模一样！',
      prompt: '图中 1 到 10 一共配成了 5 对彩虹好朋友，总和是多少？',
      options: ['45', '50', '55', '60'],
      answerIndex: 2,
      hint: '看彩虹连线：1+10=11，2+9=11，3+8=11……一共有 5 对 11 相加哦！',
      explanation: '(1+10) + (2+9) + (3+8) + (4+7) + (5+6) = 11 × 5 = 55。不用一个一个硬加！',
      takeawayTitle: '速算口诀',
      takeawayText: '连续数字求总和，头尾握手配成对；每对相等乘对数（11 × 5 = 55）！',
      speechText: '1加到10一共配成5对11，总和是多少？',
      speechLang: 'zh-CN',
    },
    {
      id: 'math-25x4',
      subject: 'math',
      category: '速算妙招 · 黄金乘法朋友',
      title: '25 找 4 变百宝箱',
      svg: svgWrap('25乘12拆成4乘3凑100示意图', '#fffdf2',
        '<rect x="18" y="28" width="112" height="84" rx="12" fill="#fff3cd" stroke="#f59e0b" stroke-width="2"/>' +
        '<text x="74" y="58" text-anchor="middle" font-size="22" font-weight="800" fill="#b45309">25 × 12</text>' +
        '<text x="74" y="82" text-anchor="middle" font-size="13" fill="#78350f">12 拆成 4 × 3</text>' +
        '<text x="74" y="101" text-anchor="middle" font-size="12" font-weight="700" fill="#d97706">25 最爱找 4！</text>' +
        '<text x="147" y="75" text-anchor="middle" font-size="20" font-weight="800" fill="#92400e">→</text>' +
        [0, 1, 2].map((i) => {
          const x = 166 + i * 48;
          return `<rect x="${x}" y="34" width="42" height="72" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>` +
            `<text x="${x + 21}" y="60" text-anchor="middle" font-size="11" font-weight="700" fill="#166534">25×4</text>` +
            `<text x="${x + 21}" y="86" text-anchor="middle" font-size="16" font-weight="800" fill="#15803d">100</text>`;
        }).join('')
      ),
      storyOrContext: '在乘法世界里，5 的好朋友是 2（5×2=10），25 的黄金好朋友是 4（25×4=100）！看到 25 × 12，先把 12 拆出 4 来。',
      prompt: '用「25 找 4 凑整百」巧算，25 × 12 等于多少？',
      options: ['250', '280', '300', '360'],
      answerIndex: 2,
      hint: '把 12 拆成 4 × 3，图里变成 3 个（25 × 4）绿色百宝箱，每个宝箱是 100！',
      explanation: '25 × 12 = 25 × (4 × 3) = (25 × 4) × 3 = 100 × 3 = 300。',
      takeawayTitle: '速算口诀',
      takeawayText: '看见 25 快找 4（25×4=100），看见 125 快找 8（125×8=1000），拆出好友秒变整百！',
      speechText: '用25找4凑整百的方法，25乘12等于多少？',
      speechLang: 'zh-CN',
    },
    {
      id: 'math-mul11',
      subject: 'math',
      category: '速算妙招 · 乘 11 魔法口诀',
      title: '两位数乘 11：两边一拉，中间相加',
      svg: svgWrap('35乘11两边一拉中间相加图解', '#f6f3ff',
        '<rect x="20" y="42" width="84" height="56" rx="10" fill="#ede9fe" stroke="#7c3aed" stroke-width="2"/>' +
        '<text x="62" y="77" text-anchor="middle" font-size="22" font-weight="800" fill="#5b21b6">35 × 11</text>' +
        '<text x="122" y="76" text-anchor="middle" font-size="20" font-weight="800" fill="#6d28d9">→</text>' +
        '<rect x="142" y="34" width="44" height="72" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>' +
        '<text x="164" y="78" text-anchor="middle" font-size="26" font-weight="800" fill="#1d4ed8">3</text>' +
        '<text x="164" y="24" text-anchor="middle" font-size="11" fill="#1e40af">往左拉</text>' +
        '<rect x="196" y="34" width="52" height="72" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>' +
        '<text x="222" y="64" text-anchor="middle" font-size="13" font-weight="700" fill="#b45309">3 + 5</text>' +
        '<text x="222" y="92" text-anchor="middle" font-size="22" font-weight="800" fill="#d97706">?</text>' +
        '<rect x="258" y="34" width="44" height="72" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>' +
        '<text x="280" y="78" text-anchor="middle" font-size="26" font-weight="800" fill="#1d4ed8">5</text>' +
        '<text x="280" y="24" text-anchor="middle" font-size="11" fill="#1e40af">往右拉</text>'
      ),
      storyOrContext: '任何两位数乘 11 都有一个神奇魔法：把十位和个位像拉窗帘一样往两边拉开，再把它们俩加起来放进中间！',
      prompt: '按照图中「两边一拉，中间相加」的魔法，35 × 11 等于多少？',
      options: ['355', '375', '385', '395'],
      answerIndex: 2,
      hint: '左边拉开是百位 3，右边拉开是个位 5，中间填上 3 + 5 的和！',
      explanation: '把 3 和 5 拉到百位和个位，中间填 3 + 5 = 8，合起来就是 385！（注意：如果中间相加满 10，记得向百位进 1 哦）。',
      takeawayTitle: '速算口诀',
      takeawayText: '两位数乘 11：两边一拉，中间相加；中间满十，向前进一！',
      speechText: '按照两边一拉中间相加的魔法，35乘11等于多少？',
      speechLang: 'zh-CN',
    },
    {
      id: 'math-sub100',
      subject: 'math',
      category: '速算妙招 · 整百减法免退位',
      title: '100 找零钱：前位凑九、末位凑十',
      svg: svgWrap('100减63拆成99加1免退位图解', '#fff7f5',
        '<rect x="18" y="24" width="110" height="92" rx="12" fill="#ffe4e6" stroke="#e11d48" stroke-width="2"/>' +
        '<text x="73" y="54" text-anchor="middle" font-size="20" font-weight="800" fill="#be123c">100 - 63</text>' +
        '<text x="73" y="78" text-anchor="middle" font-size="12" fill="#881337">100 = 99 + 1</text>' +
        '<text x="73" y="99" text-anchor="middle" font-size="12" font-weight="700" fill="#9f1239">告别连续借位！</text>' +
        '<rect x="146" y="22" width="154" height="44" rx="10" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>' +
        '<text x="223" y="49" text-anchor="middle" font-size="15" font-weight="800" fill="#0369a1">十位凑 9：9 - 6 = 3</text>' +
        '<rect x="146" y="74" width="154" height="44" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>' +
        '<text x="223" y="101" text-anchor="middle" font-size="15" font-weight="800" fill="#15803d">个位凑 10：10 - 3 = 7</text>'
      ),
      storyOrContext: '买东西拿 100 元找零时，连续退位最容易算错！其实 100 可以看成 90 + 10：十位和 6 凑成 9，个位和 3 凑成 10！',
      prompt: '用「前位凑九，末位凑十」的找零钱速算法，100 - 63 等于多少？',
      options: ['47', '37', '33', '43'],
      answerIndex: 1,
      hint: '看右边两块色卡：十位是 9 - 6 = 3，个位是 10 - 3 = 7，拼起来是几？',
      explanation: '十位：9 - 6 = 3；个位：10 - 3 = 7，合起来就是 37！验算一下：63 + 37 = 100，分毫不差！',
      takeawayTitle: '速算口诀',
      takeawayText: '整百减两位数不用借位愁：十位去凑九（9-6），个位去凑十（10-3）！',
      speechText: '用前位凑九末位凑十的方法，100减63等于多少？',
      speechLang: 'zh-CN',
    },
    {
      id: 'math-move-sign',
      subject: 'math',
      category: '速算妙招 · 带符号搬家',
      title: '小火车车厢换位置巧抵消',
      svg: svgWrap('76加39减26带符号搬家小火车示意图', '#f2fbf7',
        '<rect x="18" y="48" width="76" height="48" rx="10" fill="#bbf7d0" stroke="#16a34a" stroke-width="2"/>' +
        '<text x="56" y="78" text-anchor="middle" font-size="20" font-weight="800" fill="#14532d">76</text>' +
        '<rect x="104" y="48" width="82" height="48" rx="10" fill="#bae6fd" stroke="#0284c7" stroke-width="2"/>' +
        '<text x="145" y="78" text-anchor="middle" font-size="20" font-weight="800" fill="#0c4a6e">- 26</text>' +
        '<rect x="196" y="48" width="84" height="48" rx="10" fill="#fde68a" stroke="#d97706" stroke-width="2"/>' +
        '<text x="238" y="78" text-anchor="middle" font-size="20" font-weight="800" fill="#78350f">+ 39</text>' +
        '<path d="M238 44 C205 14, 172 14, 145 44" fill="none" stroke="#0284c7" stroke-width="2.5" stroke-dasharray="4 3"/>' +
        '<text x="160" y="24" text-anchor="middle" font-size="12" font-weight="700" fill="#0369a1">带着减号搬到 76 后面！</text>' +
        '<circle cx="40" cy="106" r="8" fill="#475569"/><circle cx="74" cy="106" r="8" fill="#475569"/>' +
        '<circle cx="128" cy="106" r="8" fill="#475569"/><circle cx="164" cy="106" r="8" fill="#475569"/>' +
        '<circle cx="220" cy="106" r="8" fill="#475569"/><circle cx="256" cy="106" r="8" fill="#475569"/>'
      ),
      storyOrContext: '计算 76 + 39 - 26 时，76 和 26 的个位都是 6（小尾巴一样）！让“- 26”带着自己的减号搬家到 76 后面先算。',
      prompt: '先算同尾巴相减，再算加法：76 + 39 - 26 等于多少？',
      options: ['79', '89', '99', '85'],
      answerIndex: 1,
      hint: '先把前两节车厢算出来：76 - 26 = 50，再加第三节车厢 39！',
      explanation: '76 + 39 - 26 = 76 - 26 + 39 = 50 + 39 = 89。记住：数字搬家时，一定要把它前面的“+”或“-”一起带上！',
      takeawayTitle: '速算口诀',
      takeawayText: '同级加减巧搬家，前面符号紧跟它；尾巴相同先相减，变成整十笑哈哈！',
      speechText: '先算76减26再加39，76加39减26等于多少？',
      speechLang: 'zh-CN',
    },
    {
      id: 'math-head-tail10',
      subject: 'math',
      category: '速算妙招 · 头同尾合十',
      title: '23 × 27：十位相同、个位凑十秒算',
      svg: svgWrap('23乘27头同尾合十速算图解', '#fff8f0',
        '<rect x="18" y="34" width="90" height="72" rx="12" fill="#ffedd5" stroke="#ea580c" stroke-width="2"/>' +
        '<text x="63" y="65" text-anchor="middle" font-size="21" font-weight="800" fill="#9a3412">23 × 27</text>' +
        '<text x="63" y="87" text-anchor="middle" font-size="11" fill="#7c2d12">头都是2，尾3+7=10</text>' +
        '<rect x="122" y="24" width="90" height="92" rx="12" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>' +
        '<text x="167" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="#1e40af">前半：头×(头+1)</text>' +
        '<text x="167" y="74" text-anchor="middle" font-size="18" font-weight="800" fill="#1d4ed8">2 × 3 = 6</text>' +
        '<text x="167" y="98" text-anchor="middle" font-size="12" fill="#1e3a8a">作百位 → 600</text>' +
        '<rect x="220" y="24" width="84" height="92" rx="12" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>' +
        '<text x="262" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="#166534">后半：尾×尾</text>' +
        '<text x="262" y="74" text-anchor="middle" font-size="18" font-weight="800" fill="#15803d">3 × 7 = 21</text>' +
        '<text x="262" y="98" text-anchor="middle" font-size="12" fill="#14532d">作后两位</text>'
      ),
      storyOrContext: '观察 23 × 27：它们的十位“头”相同（都是 2），个位“尾”加起来刚好是 10（3+7=10），这叫「头同尾合十」！',
      prompt: '把前半部分「头 × (头+1)」和后半部分「尾 × 尾」拼起来，23 × 27 等于多少？',
      options: ['421', '521', '621', '611'],
      answerIndex: 2,
      hint: '蓝卡片算出百位是 2×3 = 6，绿卡片算出后两位是 3×7 = 21，前后拼在一起就是答案！',
      explanation: '头 × (头 + 1) = 2 × 3 = 6（表示 6 个百），尾 × 尾 = 3 × 7 = 21，拼起来就是 621！（同理 35 × 35 = 1225！）',
      takeawayTitle: '速算口诀',
      takeawayText: '头同尾合十巧乘：头乘（头加一）写前面，尾乘尾（占两位）写后面！',
      speechText: '利用头同尾合十巧算，23乘27等于多少？',
      speechLang: 'zh-CN',
    },
    {
      id: 'math-trees',
      subject: 'math',
      category: '奥数经典 · 植树间隔问题',
      title: '小路种树：先数空隙再数树',
      svg: svgWrap('20米小路每隔5米种一棵树两端都种示意图', '#f1faee',
        '<line x1="34" y1="98" x2="286" y2="98" stroke="#8d6e63" stroke-width="6" stroke-linecap="round"/>' +
        [0, 1, 2, 3].map((i) => {
          const x1 = 34 + i * 63;
          const x2 = x1 + 63;
          return `<path d="M${x1 + 4} 112 L${x2 - 4} 112" stroke="#0284c7" stroke-width="2"/>` +
            `<text x="${(x1 + x2) / 2}" y="127" text-anchor="middle" font-size="11" font-weight="700" fill="#0369a1">5米</text>`;
        }).join('') +
        [0, 1, 2, 3, 4].map((i) => {
          const x = 34 + i * 63;
          return `<rect x="${x - 4}" y="70" width="8" height="28" fill="#795548"/>` +
            `<circle cx="${x}" cy="56" r="18" fill="#43a047"/>` +
            `<circle cx="${x - 5}" cy="50" r="6" fill="#66bb6a"/>`;
        }).join('') +
        '<text x="160" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#1b5e20">总长 20 米 · 两端都种树</text>'
      ),
      storyOrContext: '在一条长 20 米的小路一侧种小树，每隔 5 米种 1 棵，小路的起点和终点（两端）都要种！小心别只算除法哦。',
      prompt: '数一数图中的间隔和小树，20 米小路两端都种，一共要种几棵树？',
      options: ['4 棵', '5 棵', '6 棵', '3 棵'],
      answerIndex: 1,
      hint: '20 ÷ 5 = 4 算出的是 4 段“5 米间隔”，就像张开 5 根手指中间只有 4 个指缝一样！',
      explanation: '间隔数 = 20 ÷ 5 = 4（个）。因为起点已经先种了第 1 棵树，所以两端都种时：棵数 = 间隔数 + 1 = 4 + 1 = 5（棵）！',
      takeawayTitle: '奥数锦囊',
      takeawayText: '植树问题看手指：5 根手指 4 个缝；两端都种树，棵数 = 间隔数 + 1！',
      speechText: '20米小路每隔5米种一棵树，两端都种，一共要种几棵树？',
      speechLang: 'zh-CN',
    },
    {
      id: 'math-saw-log',
      subject: 'math',
      category: '奥数经典 · 锯木头问题',
      title: '木匠锯木头：锯成 4 段要锯几次？',
      svg: svgWrap('把一根木头锯成4段只需锯3刀示意图', '#fdf8f2',
        '<rect x="28" y="54" width="264" height="44" rx="10" fill="#d7a86e" stroke="#8d5524" stroke-width="2.5"/>' +
        '<ellipse cx="292" cy="76" rx="8" ry="22" fill="#f3d5b5" stroke="#8d5524" stroke-width="2"/>' +
        [1, 2, 3].map((i) => {
          const x = 28 + i * 66;
          return `<line x1="${x}" y1="40" x2="${x}" y2="110" stroke="#e53935" stroke-width="3" stroke-dasharray="5 3"/>` +
            `<text x="${x}" y="32" text-anchor="middle" font-size="12" font-weight="800" fill="#c62828">第${i}锯</text>`;
        }).join('') +
        [0, 1, 2, 3].map((i) => {
          const cx = 61 + i * 66;
          return `<text x="${cx}" y="81" text-anchor="middle" font-size="13" font-weight="700" fill="#4e342e">${i + 1}段</text>`;
        }).join('') +
        '<text x="160" y="128" text-anchor="middle" font-size="12" font-weight="700" fill="#6d4c41">每锯 1 次需要 3 分钟</text>'
      ),
      storyOrContext: '鲁班徒弟要把一根长木头锯成 4 小段。每锯断一次需要 3 分钟，很多同学脱口而出“4×3=12 分钟”，结果掉进陷阱啦！',
      prompt: '仔细看图里的红色锯线：把木头锯成 4 段，一共需要多少分钟？',
      options: ['12 分钟', '9 分钟', '6 分钟', '15 分钟'],
      answerIndex: 1,
      hint: '最后第 3 锯锯下去的时候，右边第 4 段木头已经自动分出来啦！先看一共锯了几次？',
      explanation: '锯的次数 = 段数 - 1 = 4 - 1 = 3（次）。每次 3 分钟，所以一共需要 3 × 3 = 9（分钟）！爬楼梯也是一样：从 1 楼爬到 4 楼只爬 3 层哦！',
      takeawayTitle: '奥数锦囊',
      takeawayText: '锯木头看刀口：锯的次数 = 段数 - 1；爬楼看层差：爬的层数 = 终点楼 - 起点楼！',
      speechText: '把木头锯成4段，每锯一次3分钟，一共需要多少分钟？',
      speechLang: 'zh-CN',
    },
    {
      id: 'math-chicken-rabbit',
      subject: 'math',
      category: '奥数经典 · 鸡兔同笼抬腿法',
      title: '吹哨子抬两腿，揪出长耳兔',
      svg: svgWrap('鸡兔同笼5只动物吹哨各抬2条腿示意图', '#fffaf0',
        '<text x="160" y="22" text-anchor="middle" font-size="12" font-weight="700" fill="#9a3412">共 5 只小动物、14 条腿 · 吹哨每只抬起 2 条腿！</text>' +
        [0, 1, 2].map((i) => {
          const cx = 46 + i * 52;
          return `<circle cx="${cx}" cy="66" r="17" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>` +
            `<text x="${cx}" y="71" text-anchor="middle" font-size="13" font-weight="700" fill="#713f12">小鸡</text>` +
            `<text x="${cx}" y="103" text-anchor="middle" font-size="11" fill="#64748b">落地0腿</text>`;
        }).join('') +
        [0, 1].map((i) => {
          const cx = 216 + i * 62;
          return `<circle cx="${cx}" cy="66" r="19" fill="#fbcfe8" stroke="#db2777" stroke-width="2"/>` +
            `<ellipse cx="${cx - 7}" cy="40" rx="4" ry="10" fill="#fbcfe8" stroke="#db2777" stroke-width="1.5"/>` +
            `<ellipse cx="${cx + 7}" cy="40" rx="4" ry="10" fill="#fbcfe8" stroke="#db2777" stroke-width="1.5"/>` +
            `<text x="${cx}" y="71" text-anchor="middle" font-size="13" font-weight="700" fill="#831843">小兔</text>` +
            `<line x1="${cx - 6}" y1="85" x2="${cx - 6}" y2="104" stroke="#db2777" stroke-width="3"/>` +
            `<line x1="${cx + 6}" y1="85" x2="${cx + 6}" y2="104" stroke="#db2777" stroke-width="3"/>` +
            `<text x="${cx}" y="120" text-anchor="middle" font-size="11" font-weight="700" fill="#be185d">还剩2腿</text>`;
        }).join('')
      ),
      storyOrContext: '草地上鸡和兔一共有 5 只，数一数共 14 条腿。饲养员吹响口哨：“每只动物都抬起 2 条腿！”小鸡一屁股坐地上，只有小兔还站着！',
      prompt: '5 只动物一共抬起了 10 条腿，地上还剩 4 条腿，请问有几只小兔？',
      options: ['1 只', '2 只', '3 只', '4 只'],
      answerIndex: 1,
      hint: '每只动物抬起 2 条腿后，每只小兔地上还站着 2 条腿。地上剩 4 条腿够站几只小兔？',
      explanation: '5 只动物各抬 2 条腿，共抬起 5 × 2 = 10 条腿；地上剩下的 14 - 10 = 4 条腿全是兔子的（每只兔剩 2 条），所以兔子有 4 ÷ 2 = 2 只，小鸡有 5 - 2 = 3 只！',
      takeawayTitle: '奥数锦囊',
      takeawayText: '鸡兔同笼不用慌，一声哨响抬两腿；总腿减去双倍头，剩腿除二就是兔！',
      speechText: '鸡和兔共5只，共14条腿，用抬腿法算一算有几只小兔？',
      speechLang: 'zh-CN',
    },
    {
      id: 'math-queue-overlap',
      subject: 'math',
      category: '奥数经典 · 排队重叠问题',
      title: '排队报数：别把主角数两遍',
      svg: svgWrap('排队从左数第4从右数第5示意图', '#f4f8ff',
        [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const cx = 32 + i * 36.5;
          const isHero = i === 3;
          return `<circle cx="${cx}" cy="68" r="${isHero ? 16 : 12}" fill="${isHero ? '#fbbf24' : '#bfdbfe'}" stroke="${isHero ? '#d97706' : '#2563eb'}" stroke-width="2"/>` +
            `<text x="${cx}" y="73" text-anchor="middle" font-size="${isHero ? 13 : 11}" font-weight="700" fill="#1e293b">${isHero ? '★明' : i + 1}</text>`;
        }).join('') +
        '<path d="M24 38 L146 38" stroke="#2563eb" stroke-width="2.5"/><text x="85" y="28" text-anchor="middle" font-size="12" font-weight="700" fill="#1d4ed8">从左数排第 4 →</text>' +
        '<path d="M296 106 L136 106" stroke="#e11d48" stroke-width="2.5"/><text x="216" y="124" text-anchor="middle" font-size="12" font-weight="700" fill="#be123c">← 从右数排第 5</text>'
      ),
      storyOrContext: '体育课站成一排，戴五角星的小明发现：从左边数自己排在第 4 个，从右边数自己排在第 5 个。',
      prompt: '看图想一想：小明这一排一共有多少个小朋友？',
      options: ['9 人', '8 人', '7 人', '10 人'],
      answerIndex: 1,
      hint: '蓝线从左数数了小明 1 次，红线从右数又数了小明 1 次！4 + 5 里面小明被算了几次？',
      explanation: '4 + 5 = 9（人）里，小明被左右两边各数了一次，重复多算了 1 次，所以总人数 = 4 + 5 - 1 = 8（人）！',
      takeawayTitle: '奥数锦囊',
      takeawayText: '排队问题画圆圈：左右都数到自己，两数相加再减 1；左右都没数自己（之间有几人），再多减 1！',
      speechText: '小明从左数排第4，从右数排第5，这一排一共有多少人？',
      speechLang: 'zh-CN',
    },
    {
      id: 'math-share-equal',
      subject: 'math',
      category: '奥数经典 · 移多补少问题',
      title: '分草莓：给多少才能一样多？',
      svg: svgWrap('哥哥14颗草莓妹妹8颗草莓移多补少图解', '#fff5f7',
        '<text x="52" y="54" text-anchor="middle" font-size="13" font-weight="700" fill="#9f1239">哥哥 14 颗</text>' +
        '<rect x="92" y="38" width="110" height="24" rx="8" fill="#fecdd3" stroke="#e11d48" stroke-width="2"/>' +
        '<text x="147" y="54" text-anchor="middle" font-size="12" font-weight="700" fill="#881337">相同 8 颗</text>' +
        '<rect x="206" y="38" width="44" height="24" rx="8" fill="#fde68a" stroke="#d97706" stroke-width="2"/>' +
        '<text x="228" y="54" text-anchor="middle" font-size="12" font-weight="800" fill="#92400e">多3</text>' +
        '<rect x="254" y="38" width="44" height="24" rx="8" fill="#bbf7d0" stroke="#16a34a" stroke-width="2"/>' +
        '<text x="276" y="54" text-anchor="middle" font-size="12" font-weight="800" fill="#166534">移3</text>' +
        '<text x="52" y="102" text-anchor="middle" font-size="13" font-weight="700" fill="#0369a1">妹妹 8 颗</text>' +
        '<rect x="92" y="86" width="110" height="24" rx="8" fill="#bae6fd" stroke="#0284c7" stroke-width="2"/>' +
        '<text x="147" y="102" text-anchor="middle" font-size="12" font-weight="700" fill="#0c4a6e">原有 8 颗</text>' +
        '<rect x="206" y="86" width="44" height="24" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2" stroke-dasharray="4 2"/>' +
        '<text x="228" y="102" text-anchor="middle" font-size="12" font-weight="800" fill="#166534">+3</text>' +
        '<path d="M276 64 C276 82, 256 96, 250 96" fill="none" stroke="#16a34a" stroke-width="2.5"/>'
      ),
      storyOrContext: '哥哥摘了 14 颗草莓，妹妹摘了 8 颗草莓，哥哥比妹妹多 6 颗。如果哥哥把多出的 6 颗全给妹妹，妹妹反而比哥哥多了！',
      prompt: '看图中的色块：哥哥给妹妹几颗草莓，两人的草莓才刚好一样多？',
      options: ['6 颗', '4 颗', '3 颗', '2 颗'],
      answerIndex: 2,
      hint: '哥哥每给妹妹 1 颗，哥哥少 1、妹妹多 1，差距就缩小 2 颗！所以只要把多出来的 6 颗平分一半。',
      explanation: '两人相差 14 - 8 = 6（颗），把多出来的 6 颗分成相等的两半：6 ÷ 2 = 3（颗）。哥哥给妹妹 3 颗后，两人都是 11 颗！',
      takeawayTitle: '奥数锦囊',
      takeawayText: '移多补少别全给：先算两人相差几，只移相差的一半（差 ÷ 2 = 给的数）！',
      speechText: '哥哥有14颗草莓，妹妹有8颗，哥哥给妹妹几颗两人就一样多？',
      speechLang: 'zh-CN',
    },
    {
      id: 'math-snail-well',
      subject: 'math',
      category: '奥数经典 · 蜗牛爬井问题',
      title: '小蜗牛爬井：最后一天不下滑！',
      svg: svgWrap('10米深井小蜗牛白天爬4米晚滑2米示意图', '#f3faf8',
        '<rect x="38" y="18" width="54" height="106" rx="6" fill="#e2e8f0" stroke="#475569" stroke-width="2"/>' +
        '<line x1="30" y1="22" x2="104" y2="22" stroke="#16a34a" stroke-width="3"/>' +
        '<text x="120" y="26" font-size="12" font-weight="800" fill="#15803d">10米井口（爬出就不滑啦！）</text>' +
        '<line x1="38" y1="62" x2="92" y2="62" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 3"/>' +
        '<text x="120" y="66" font-size="12" font-weight="700" fill="#b45309">6米线：第3晚到这里</text>' +
        '<text x="120" y="92" font-size="12" fill="#334155">每天净爬：4 - 2 = 2米</text>' +
        '<text x="120" y="114" font-size="12" font-weight="700" fill="#0284c7">第4天白天：6 + 4 = 10米冲顶！</text>' +
        '<circle cx="65" cy="56" r="10" fill="#fb923c"/><circle cx="65" cy="56" r="5" fill="#fed7aa"/>'
      ),
      storyOrContext: '一口井深 10 米，小蜗牛从井底往上爬：白天向上爬 4 米，晚上睡觉滑下 2 米。别直接用 10 ÷ 2 = 5 天哦，有惊喜！',
      prompt: '小蜗牛在第几天白天就能爬出 10 米深的井口？',
      options: ['第 5 天', '第 4 天', '第 3 天', '第 6 天'],
      answerIndex: 1,
      hint: '最后一天白天能一口气爬 4 米！只要前几天晚上爬到 10 - 4 = 6 米处，第二天白天直接爬出井口不再下滑！',
      explanation: '先留出最后一天冲刺的 4 米：10 - 4 = 6（米）。前几天每天净爬 4 - 2 = 2（米），爬到 6 米需要 6 ÷ 2 = 3（天）。第 4 天白天从 6 米再爬 4 米刚好到 10 米出井！',
      takeawayTitle: '奥数锦囊',
      takeawayText: '蜗牛爬井防陷阱：井深先减白天爬，算出前面铺垫天，再加最后冲刺 1 天！',
      speechText: '10米深井，小蜗牛白天爬4米晚上下滑2米，第几天能爬出井口？',
      speechLang: 'zh-CN',
    },
    {
      id: 'math-scale-swap',
      subject: 'math',
      category: '奥数经典 · 天平等量代换',
      title: '水果天平变变变',
      svg: svgWrap('1个西瓜等于2个菠萝1个菠萝等于3个苹果天平示意图', '#f7fee7',
        '<line x1="26" y1="88" x2="144" y2="88" stroke="#475569" stroke-width="3"/><polygon points="85,88 77,112 93,112" fill="#64748b"/>' +
        '<circle cx="52" cy="66" r="19" fill="#22c55e" stroke="#15803d" stroke-width="2"/><text x="52" y="70" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">西瓜</text>' +
        '<ellipse cx="110" cy="68" rx="11" ry="15" fill="#facc15" stroke="#ca8a04" stroke-width="2"/>' +
        '<ellipse cx="132" cy="68" rx="11" ry="15" fill="#facc15" stroke="#ca8a04" stroke-width="2"/>' +
        '<text x="121" y="42" text-anchor="middle" font-size="11" font-weight="700" fill="#854d0e">2个菠萝</text>' +
        '<line x1="176" y1="88" x2="298" y2="88" stroke="#475569" stroke-width="3"/><polygon points="237,88 229,112 245,112" fill="#64748b"/>' +
        '<ellipse cx="198" cy="68" rx="11" ry="15" fill="#facc15" stroke="#ca8a04" stroke-width="2"/>' +
        '<circle cx="254" cy="72" r="9" fill="#ef4444"/><circle cx="273" cy="72" r="9" fill="#ef4444"/><circle cx="292" cy="72" r="9" fill="#ef4444"/>' +
        '<text x="273" y="48" text-anchor="middle" font-size="11" font-weight="700" fill="#991b1b">3个苹果</text>'
      ),
      storyOrContext: '看两架平衡的水果天平：左边天平上 1 个大西瓜和 2 个菠萝一样重；右边天平上 1 个菠萝和 3 个红苹果一样重。',
      prompt: '把菠萝全部换成红苹果，1 个大西瓜等于几个红苹果的重量？',
      options: ['5 个', '6 个', '4 个', '8 个'],
      answerIndex: 1,
      hint: '1 个菠萝可以换成 3 个红苹果，那左边天平上的 2 个菠萝一共能换成几个红苹果？',
      explanation: '1 个菠萝 = 3 个苹果，那么 2 个菠萝 = 3 × 2 = 6（个）苹果。因为 1 个西瓜 = 2 个菠萝，所以 1 个西瓜 = 6 个苹果！',
      takeawayTitle: '奥数锦囊',
      takeawayText: '等量代换找桥梁：找到中间联络员（菠萝），把大物品一步步替换成小物品！',
      speechText: '1个西瓜等于2个菠萝，1个菠萝等于3个苹果，1个西瓜等于几个苹果？',
      speechLang: 'zh-CN',
    },
    {
      id: 'math-count-segments',
      subject: 'math',
      category: '奥数经典 · 巧数几何线段',
      title: '小火车站数路线：基础段连加法',
      svg: svgWrap('ABCD四个火车站共6条线段示意图', '#f5f7ff',
        '<line x1="44" y1="92" x2="276" y2="92" stroke="#1e293b" stroke-width="4"/>' +
        ['A', 'B', 'C', 'D'].map((ch, i) => {
          const x = 44 + i * 77.3;
          return `<circle cx="${x}" cy="92" r="11" fill="#3b82f6" stroke="#1d4ed8" stroke-width="2"/>` +
            `<text x="${x}" y="96" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">${ch}</text>`;
        }).join('') +
        '<path d="M44 80 C65 56, 100 56, 121 80" fill="none" stroke="#16a34a" stroke-width="2"/>' +
        '<path d="M121 80 C142 56, 177 56, 198 80" fill="none" stroke="#16a34a" stroke-width="2"/>' +
        '<path d="M198 80 C219 56, 254 56, 276 80" fill="none" stroke="#16a34a" stroke-width="2"/>' +
        '<path d="M44 78 C90 32, 152 32, 198 78" fill="none" stroke="#f59e0b" stroke-width="2"/>' +
        '<path d="M121 78 C167 32, 230 32, 276 78" fill="none" stroke="#f59e0b" stroke-width="2"/>' +
        '<path d="M44 76 C110 8, 210 8, 276 76" fill="none" stroke="#ef4444" stroke-width="2"/>' +
        '<text x="160" y="124" text-anchor="middle" font-size="12" font-weight="700" fill="#334155">绿(1站)3条 + 橙(2站)2条 + 红(3站)1条</text>'
      ),
      storyOrContext: '高铁线路上有 A、B、C、D 四个车站。不仅相邻两站之间是一条线段，跨两站（如 A 到 C）、跨三站（A 到 D）也是线段哦！',
      prompt: '图中 A—B—C—D 一共有多少条不同的线段？',
      options: ['3 条', '4 条', '6 条', '8 条'],
      answerIndex: 2,
      hint: '先数最短的绿色基本小段有 3 段，再算 3 + 2 + 1 试试！',
      explanation: '最短的基本小段（AB、BC、CD）有 3 条；由两小段拼成的（AC、BD）有 2 条；由三小段拼成的（AD）有 1 条，一共 3 + 2 + 1 = 6（条）！',
      takeawayTitle: '奥数锦囊',
      takeawayText: '数线段/数角/数长方形通用秘诀：先数最小基本段有几，就从几一直加到 1（3+2+1=6）！',
      speechText: '铁路线上有A、B、C、D四个站，一共有多少条不同的线段？',
      speechLang: 'zh-CN',
    },

    // ==================== 2. 语文故事·好词好句 (15 题) ====================
    {
      id: 'cn-story-caochong',
      subject: 'chinese',
      category: '历史小故事 · 科学智慧',
      title: '《曹冲称象》：大船当大秤',
      svg: svgWrap('曹冲称象大船吃水线与石头示意图', '#eef9ff',
        '<rect x="4" y="92" width="312" height="44" rx="10" fill="#bae6fd"/>' +
        '<path d="M36 74 L138 74 L122 106 L52 106 Z" fill="#b45309" stroke="#78350f" stroke-width="2"/>' +
        '<line x1="44" y1="92" x2="130" y2="92" stroke="#ef4444" stroke-width="3"/>' +
        '<circle cx="86" cy="54" r="18" fill="#94a3b8"/><circle cx="70" cy="50" r="10" fill="#94a3b8"/>' +
        '<path d="M62 54 Q54 68 60 72" fill="none" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>' +
        '<text x="87" y="124" text-anchor="middle" font-size="11" font-weight="700" fill="#0369a1">① 大象上船刻红线</text>' +
        '<text x="162" y="76" text-anchor="middle" font-size="20" font-weight="800" fill="#0284c7">=</text>' +
        '<path d="M186 74 L288 74 L272 106 L202 106 Z" fill="#b45309" stroke="#78350f" stroke-width="2"/>' +
        '<line x1="194" y1="92" x2="280" y2="92" stroke="#ef4444" stroke-width="3"/>' +
        '<circle cx="218" cy="66" r="8" fill="#64748b"/><circle cx="236" cy="64" r="10" fill="#475569"/><circle cx="256" cy="66" r="9" fill="#64748b"/>' +
        '<text x="237" y="124" text-anchor="middle" font-size="11" font-weight="700" fill="#0369a1">② 装石头沉到同一红线</text>'
      ),
      storyOrContext: '三国时有人送来一头巨象，大人们愁着没有那么大的秤。年仅七岁的曹冲灵机一动：先把大象牵上船，在船身齐水面的地方刻一条线；再牵下大象装上石头，等船沉到同一条刻线，分批称石头就行啦！',
      prompt: '曹冲称象运用的核心智慧，和数学里的哪种思想一模一样？',
      options: ['把大象锯开来称', '等量代换与化整为零（用石头代替大象分批称）', '凭眼睛猜大象的重量', '造一杆比房子还大的铁秤'],
      answerIndex: 1,
      hint: '看图里的红色吃水线：船沉到同样的位置，说明整船石头的总重量和大象相等，石头又可以一小筐一小筐地称！',
      explanation: '同样吃水深度代表大象重量等于石头总重（等量代换），而大石头可以分成许多小份用普通秤来称（化整为零），曹冲既爱护了大象又解决了难题！',
      takeawayTitle: '好词好句百宝箱',
      takeawayText: '✨ 好词积累：【灵机一动】【化整为零】【恍然大悟】\n📝 佳句模仿：遇到难题别着急，曹冲灵机一动，用大船和石头巧妙称出了巨象的重量。',
      speechText: '三国时，七岁的曹冲灵机一动，先把大象牵上船，在船身齐水面的地方刻一条线，再换装石头到同一条刻线，分批称出石头重量。',
      speechLang: 'zh-CN',
    },
    {
      id: 'cn-story-simaguang',
      subject: 'chinese',
      category: '历史小故事 · 逆向思维',
      title: '《司马光砸缸》：让水离开人！',
      svg: svgWrap('司马光举石砸破水缸水流出来示意图', '#f0f9ff',
        '<ellipse cx="188" cy="44" rx="54" ry="12" fill="#60a5fa" stroke="#1d4ed8" stroke-width="2.5"/>' +
        '<path d="M134 44 Q128 112 188 114 Q248 112 242 44" fill="#3b82f6" stroke="#1d4ed8" stroke-width="2.5"/>' +
        '<polygon points="154,82 170,74 166,94" fill="#eff6ff"/>' +
        '<path d="M156 86 Q116 92 98 118" fill="none" stroke="#38bdf8" stroke-width="7" stroke-linecap="round"/>' +
        '<circle cx="72" cy="58" r="13" fill="#fde68a" stroke="#b45309" stroke-width="2"/>' +
        '<rect x="62" y="72" width="20" height="32" rx="6" fill="#22c55e"/>' +
        '<circle cx="96" cy="64" r="9" fill="#64748b"/>' +
        '<text x="160" y="22" text-anchor="middle" font-size="12" font-weight="700" fill="#1e3a8a">顺着想：把人拉出缸（太高够不着）→ 反着想：砸缸放水！</text>'
      ),
      storyOrContext: '花园里有个小朋友不小心掉进了装满水的大假山缸！别的小伙伴吓得哭着跑去找大人，司马光却沉着冷静，抱起一块石头使劲砸破水缸——水哗啦啦流出来，小伙伴得救了！',
      prompt: '司马光为什么能在危急时刻救出同伴？他用了怎样的思考方式？',
      options: ['逆向思考：拉不出人，就砸缸“让水离开人”', '力气比大人还大，直接把大水缸举起来', '跑得比别人快，去村外喊来了救兵', '跳进大水缸里一起等大人'],
      answerIndex: 0,
      hint: '大家都只想着“怎么让人离开水”，个子小够不着缸口；司马光反过来想了一步！',
      explanation: '常规思路是“让人离开水”，但小孩爬不上高水缸；司马光急中生智反过来想——“让水离开人”，一下就抓住了救人的关键！',
      takeawayTitle: '好词好句百宝箱',
      takeawayText: '✨ 好词积累：【沉着冷静】【急中生智】【转危为安】\n📝 佳句模仿：危急关头，司马光沉着冷静、急中生智，用石头砸破水缸救出了同伴。',
      speechText: '危急关头，司马光沉着冷静、急中生智，反过来想让水离开人，用石头砸破水缸救出了同伴。',
      speechLang: 'zh-CN',
    },
    {
      id: 'cn-story-luban',
      subject: 'chinese',
      category: '历史小故事 · 观察大自然',
      title: '《鲁班造锯》：小茅草里的大发明',
      svg: svgWrap('鲁班观察带锯齿的茅草发明铁锯示意图', '#f4fbf2',
        '<rect x="20" y="24" width="124" height="92" rx="12" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>' +
        '<path d="M40 86 L52 72 L64 86 L76 72 L88 86 L100 72 L112 86 L124 72" fill="none" stroke="#15803d" stroke-width="3"/>' +
        '<text x="82" y="48" text-anchor="middle" font-size="13" font-weight="800" fill="#166534">🌿 茅草叶边缘</text>' +
        '<text x="82" y="106" text-anchor="middle" font-size="11" fill="#14532d">长满锋利小细齿</text>' +
        '<text x="160" y="74" text-anchor="middle" font-size="22" font-weight="800" fill="#15803d">💡→</text>' +
        '<rect x="180" y="24" width="120" height="92" rx="12" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>' +
        '<rect x="196" y="54" width="72" height="18" fill="#94a3b8"/>' +
        '<path d="M196 72 L204 82 L212 72 L220 82 L228 72 L236 82 L244 72 L252 82 L260 72 L268 82" fill="none" stroke="#475569" stroke-width="2.5"/>' +
        '<rect x="268" y="50" width="16" height="28" rx="4" fill="#b45309"/>' +
        '<text x="240" y="44" text-anchor="middle" font-size="13" font-weight="800" fill="#92400e">🪚 锋利铁锯子</text>'
      ),
      storyOrContext: '古代工匠鲁班上山砍木头时，手指不小心被一根软软的茅草划破了。他没有生气，而是蹲下来明察秋毫——原来茅草叶边长着一排锋利的小细齿！鲁班立刻模仿它打造出了省力的铁锯。',
      prompt: '鲁班是从什么身上得到灵感，发明出木工锯子的？',
      options: ['老虎尖尖的爪子', '天上闪电的形状', '叶子边缘长满小细齿的茅草', '河里游动的小鱼尾巴'],
      answerIndex: 2,
      hint: '看看左边绿色卡片里划破鲁班手指的植物特征！',
      explanation: '大自然是最好的老师！鲁班不仅善于观察茅草边缘的小细齿，还能举一反三把细齿做到铁片上，这就是“仿生发明”。',
      takeawayTitle: '好词好句百宝箱',
      takeawayText: '✨ 好词积累：【明察秋毫】【别具匠心】【举一反三】\n📝 佳句模仿：只要我们留心观察大自然，一片小小的茅草叶也能启发别具匠心的大发明。',
      speechText: '鲁班仔细观察茅草叶边缘的一排小细齿，举一反三发明了锋利的铁锯。',
      speechLang: 'zh-CN',
    },
    {
      id: 'cn-story-tianji',
      subject: 'chinese',
      category: '历史小故事 · 统筹策略',
      title: '《田忌赛马》：换个顺序反败为胜',
      svg: svgWrap('田忌赛马三局两胜对阵连线图', '#fff9f0',
        '<text x="72" y="24" text-anchor="middle" font-size="13" font-weight="800" fill="#b91c1c">齐威王的马</text>' +
        '<text x="248" y="24" text-anchor="middle" font-size="13" font-weight="800" fill="#15803d">田忌的马（孙膑妙计）</text>' +
        '<rect x="26" y="34" width="92" height="24" rx="6" fill="#fee2e2"/><text x="72" y="50" text-anchor="middle" font-size="12" font-weight="700" fill="#991b1b">上等马（极快）</text>' +
        '<rect x="26" y="68" width="92" height="24" rx="6" fill="#fee2e2"/><text x="72" y="84" text-anchor="middle" font-size="12" font-weight="700" fill="#991b1b">中等马（较快）</text>' +
        '<rect x="26" y="102" width="92" height="24" rx="6" fill="#fee2e2"/><text x="72" y="118" text-anchor="middle" font-size="12" font-weight="700" fill="#991b1b">下等马（普通）</text>' +
        '<rect x="202" y="34" width="92" height="24" rx="6" fill="#e2e8f0"/><text x="248" y="50" text-anchor="middle" font-size="12" fill="#475569">下等马（负1局）</text>' +
        '<rect x="202" y="68" width="92" height="24" rx="6" fill="#dcfce7"/><text x="248" y="84" text-anchor="middle" font-size="12" font-weight="700" fill="#166534">上等马（胜!）</text>' +
        '<rect x="202" y="102" width="92" height="24" rx="6" fill="#dcfce7"/><text x="248" y="118" text-anchor="middle" font-size="12" font-weight="700" fill="#166534">中等马（胜!）</text>' +
        '<line x1="120" y1="46" x2="200" y2="46" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4 3"/>' +
        '<line x1="120" y1="80" x2="200" y2="80" stroke="#16a34a" stroke-width="2.5"/>' +
        '<line x1="120" y1="114" x2="200" y2="114" stroke="#16a34a" stroke-width="2.5"/>'
      ),
      storyOrContext: '战国时大将田忌和齐威王赛马，同等级的马齐威王都快一点点。军师孙膑说：“不用换马！只要改变出场顺序就能赢！”最终田忌以 2 胜 1 负反败为胜！',
      prompt: '看图中的对阵表，孙膑是怎样安排田忌三匹马出场顺序的？',
      options: ['让三匹马绑在一起同时跑', '用下等马对齐王上等马，再用上等马赢中等马、中等马赢下等马', '半夜偷偷喂齐威王的马吃饱草跑不动', '只跑第一局就不比了'],
      answerIndex: 1,
      hint: '看右边绿色获胜的两局：虽然第一局用下等马主动输给对方最强的马，但后面两局田忌的马都比对方高一档！',
      explanation: '同样三匹马，硬碰硬会 0:3 全输；孙膑懂得从全局出发，舍弃第一局，稳拿后两局，2:1 赢得整场比赛，这就是博弈与统筹策略！',
      takeawayTitle: '好词好句百宝箱',
      takeawayText: '✨ 好词积累：【运筹帷幄】【反败为胜】【出奇制胜】\n📝 佳句模仿：孙膑运筹帷幄，只巧妙调整了赛马的出场顺序，就帮助田忌反败为胜。',
      speechText: '孙膑运筹帷幄，用下等马对齐王上等马，再用上等马赢中等马、中等马赢下等马，三局两胜反败为胜。',
      speechLang: 'zh-CN',
    },
    {
      id: 'cn-story-tiechu',
      subject: 'chinese',
      category: '历史小故事 · 坚持的力量',
      title: '《铁杵磨成针》：小溪边的启示',
      svg: svgWrap('李白在溪边看到老奶奶把粗铁棒磨成细绣花针示意图', '#f5f8ff',
        '<path d="M10 116 Q90 100 170 116 T310 114 L310 136 L10 136 Z" fill="#93c5fd"/>' +
        '<ellipse cx="106" cy="88" rx="46" ry="18" fill="#cbd5e1" stroke="#64748b" stroke-width="2"/>' +
        '<rect x="64" y="54" width="84" height="16" rx="8" fill="#475569"/>' +
        '<text x="106" y="42" text-anchor="middle" font-size="12" font-weight="700" fill="#334155">粗粗的铁杵（铁棒）</text>' +
        '<text x="174" y="68" text-anchor="middle" font-size="18" font-weight="800" fill="#2563eb">日日磨 →</text>' +
        '<line x1="214" y1="62" x2="288" y2="62" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="218" cy="62" r="2.5" fill="#fff"/>' +
        '<text x="252" y="44" text-anchor="middle" font-size="12" font-weight="700" fill="#1d4ed8">亮闪闪的绣花针</text>' +
        '<text x="252" y="88" text-anchor="middle" font-size="11" fill="#1e40af">“只要功夫深！”</text>'
      ),
      storyOrContext: '大诗人李白小时候贪玩逃学，在溪边遇到一位白发老奶奶正在大石头上磨一根粗铁棒（铁杵）。老奶奶笑着说：“只要每天坚持磨下去，总有一天能把它磨成细细的绣花针！”李白深受感动，从此发奋读书。',
      prompt: '成语俗语「只要功夫深，铁杵磨成针」告诉我们什么道理？',
      options: ['只要有恒心、肯下苦功夫坚持，再难的事情也能成功', '做针一定要去小溪边找大石头磨', '铁棒比绣花针更值钱', '读书不需要每天积累，临时抱佛脚就行'],
      answerIndex: 0,
      hint: '粗粗的铁棒一天磨不细，但日复一日坚持不放弃，终会变成精致的绣花针！',
      explanation: '学习就像磨铁杵一样，不怕慢，只怕停。每天进步一点点，日积月累就能练成真本领，李白后来也成了举世闻名的“诗仙”！',
      takeawayTitle: '好词好句百宝箱',
      takeawayText: '✨ 名句积累：【只要功夫深，铁杵磨成针】 · 好词：【锲而不舍】【日积月累】\n📝 佳句模仿：练琴和写字都没有捷径，“只要功夫深，铁杵磨成针”，每天坚持练习一定会闪闪发光。',
      speechText: '只要功夫深，铁杵磨成针。只要有恒心坚持努力，再难的事也能做成。',
      speechLang: 'zh-CN',
    },
    {
      id: 'cn-idiom-hualong',
      subject: 'chinese',
      category: '成语故事 · 神来之笔',
      title: '《画龙点睛》：一笔让巨龙腾空',
      svg: svgWrap('张僧繇给金龙点上明亮眼睛腾云驾雾示意图', '#fffbeb',
        '<circle cx="64" cy="96" r="24" fill="#e0f2fe"/><circle cx="92" cy="100" r="20" fill="#bae6fd"/>' +
        '<path d="M58 78 Q112 24 176 58 T274 44" fill="none" stroke="#f59e0b" stroke-width="16" stroke-linecap="round"/>' +
        '<path d="M58 78 Q112 24 176 58 T274 44" fill="none" stroke="#fbbf24" stroke-width="10" stroke-linecap="round"/>' +
        '<circle cx="276" cy="42" r="16" fill="#f59e0b"/>' +
        '<circle cx="280" cy="39" r="5" fill="#fff"/><circle cx="281" cy="39" r="2.8" fill="#dc2626"/>' +
        '<line x1="292" y1="18" x2="283" y2="36" stroke="#78350f" stroke-width="3"/>' +
        '<text x="160" y="122" text-anchor="middle" font-size="12" font-weight="700" fill="#92400e">画笔轻轻点上眼睛，金龙立刻破壁腾空！</text>'
      ),
      storyOrContext: '南北朝大画家张僧繇在墙上画了四条威风凛凛的龙，却都没画眼睛。他说：“点上眼睛龙就会飞走！”大家不信，他便给其中两条龙点上眼睛——顿时电闪雷鸣，两条金龙破壁飞上云霄！',
      prompt: '老师夸奖你的作文结尾写得真是「画龙点睛」，老师是在夸什么？',
      options: ['夸你在作文本上画了一条漂亮的小龙', '说你的作文写得太长了，需要删掉结尾', '夸你在关键处加上了最精彩有力的一句话，让整篇作文立刻生动起来', '提醒你写字时不要漏掉笔画里的“点”'],
      answerIndex: 2,
      hint: '没点眼睛时龙只是墙上的画，点上眼睛这最关键的一笔，整条龙就活灵活现飞起来啦！',
      explanation: '「画龙点睛」比喻写文章或讲话时，在最关键的地方加上一两句精辟生动的话，使整个内容立刻更加传神有力！',
      takeawayTitle: '好词好句百宝箱',
      takeawayText: '✨ 好词积累：【画龙点睛】【活灵活现】【神来之笔】\n📝 佳句模仿：这篇游记最后那句感悟真是画龙点睛，一下子写出了春天的蓬勃生机。',
      speechText: '画龙点睛比喻写文章或说话时，在关键处加上精彩的一笔，让内容立刻生动传神。',
      speechLang: 'zh-CN',
    },
    {
      id: 'cn-idiom-wangyang',
      subject: 'chinese',
      category: '成语故事 · 知错就改',
      title: '《亡羊补牢》：现在修羊圈晚不晚？',
      svg: svgWrap('牧羊人用木板修补羊圈破洞保护小绵羊示意图', '#f4fbf4',
        '<rect x="34" y="42" width="166" height="72" rx="8" fill="#ecfccb" stroke="#854d0e" stroke-width="3" stroke-dasharray="14 6"/>' +
        '<circle cx="84" cy="78" r="16" fill="#fff" stroke="#94a3b8" stroke-width="2"/><circle cx="96" cy="74" r="9" fill="#334155"/>' +
        '<circle cx="142" cy="82" r="16" fill="#fff" stroke="#94a3b8" stroke-width="2"/><circle cx="154" cy="78" r="9" fill="#334155"/>' +
        '<rect x="190" y="56" width="22" height="44" rx="4" fill="#f59e0b" stroke="#b45309" stroke-width="2"/>' +
        '<text x="256" y="64" text-anchor="middle" font-size="13" font-weight="800" fill="#166534">🔨 及时修补</text>' +
        '<text x="256" y="86" text-anchor="middle" font-size="12" fill="#15803d">剩下的小羊</text>' +
        '<text x="256" y="104" text-anchor="middle" font-size="12" font-weight="700" fill="#15803d">一头也没少！</text>' +
        '<text x="116" y="26" text-anchor="middle" font-size="12" font-weight="700" fill="#78350f">“亡”= 丢失 · “牢”= 牲口圈</text>'
      ),
      storyOrContext: '古时候有个人养了几只羊，羊圈破了个窟窿，夜里狼钻进来叼走了一只。第一次他没修，第二天又丢了一只！他赶紧拿木板把窟窿堵得严严实实，从此他的羊再也没有丢过。',
      prompt: '「亡羊补牢，为时未晚」在学习生活中最适合用来鼓励谁？',
      options: ['考试粗心做错了题，立刻整理错题本认真弄懂的同学', '觉得反正已经迟到了，干脆今天不去上学的同学', '还没有下雨，提前带好雨伞出门的同学', '把别人的玩具弄坏后偷偷藏起来的同学'],
      answerIndex: 0,
      hint: '“亡”是丢失，“牢”是羊圈。发现漏洞（错题/错误）后马上补救，以后就不会再犯同样的错啦！',
      explanation: '做错题就像羊圈破了洞，只要不灰心、及时把知识漏洞补上（亡羊补牢），下次就不会再丢分，永远都不算晚！',
      takeawayTitle: '好词好句百宝箱',
      takeawayText: '✨ 好词积累：【亡羊补牢】【知错就改】【未雨绸缪（事先防备）】\n📝 佳句模仿：发现计算粗心后，我马上建立错题本亡羊补牢，再也没掉进同一个陷阱里。',
      speechText: '亡羊补牢告诉我们，出了差错只要及时想办法补救，就不算晚。',
      speechLang: 'zh-CN',
    },
    {
      id: 'cn-idiom-kezhou',
      subject: 'chinese',
      category: '成语故事 · 灵活变通',
      title: '《刻舟求剑》：船走了，剑还在原地呀！',
      svg: svgWrap('宝剑掉进河底而小船往前开走刻舟求剑示意图', '#eff8ff',
        '<rect x="4" y="76" width="312" height="60" rx="10" fill="#bae6fd"/>' +
        '<line x1="74" y1="88" x2="74" y2="122" stroke="#64748b" stroke-width="3"/><polygon points="74,128 69,118 79,118" fill="#475569"/>' +
        '<rect x="66" y="84" width="16" height="4" fill="#d97706"/>' +
        '<text x="74" y="70" text-anchor="middle" font-size="11" font-weight="700" fill="#0369a1">掉剑位置</text>' +
        '<path d="M104 54 L196 54" stroke="#0284c7" stroke-width="2" stroke-dasharray="5 3"/>' +
        '<text x="150" y="44" text-anchor="middle" font-size="11" font-weight="700" fill="#0369a1">小船往前开走啦 →</text>' +
        '<path d="M204 64 L292 64 L278 86 L218 86 Z" fill="#b45309" stroke="#78350f" stroke-width="2"/>' +
        '<text x="248" y="78" text-anchor="middle" font-size="12" font-weight="800" fill="#fef08a">✕ 船边记号</text>' +
        '<text x="248" y="114" text-anchor="middle" font-size="11" font-weight="700" fill="#be123c">从这里下水能找到吗？</text>'
      ),
      storyOrContext: '楚国有个人坐船过江，一不小心宝剑掉进江里。他不慌不忙掏出小刀，在船舷上刻了个记号说：“我的剑是从这儿掉下去的！”等船靠了岸，他顺着记号跳进水里找剑，结果连剑影也没摸着。',
      prompt: '《刻舟求剑》里的楚国人错在了哪里？这个故事提醒我们什么？',
      options: ['情况已经变化了（船走了剑没走），看问题不能死板守旧，要根据变化灵活处理', '他刻的记号太小了，应该用红漆画大一点', '他应该等明天江水退潮了再按船上的记号找', '宝剑掉进水里会自动游到岸边'],
      answerIndex: 0,
      hint: '看看图左边的水底宝剑和右边的船舷记号：宝剑跟着船一起移动了吗？',
      explanation: '宝剑沉在江心水底不动，船却已经开到了岸边。世界上的事物在不断变化，如果死守老记号、老办法不知变通，就会闹笑话啦！',
      takeawayTitle: '好词好句百宝箱',
      takeawayText: '✨ 好词积累：【刻舟求剑（反面）】【随机应变（正面）】【灵活变通】\n📝 佳句模仿：环境已经变了，我们可不能刻舟求剑，而要学会动脑筋随机应变。',
      speechText: '刻舟求剑提醒我们，事情已经发生变化时，不能死守老办法，要学会随机应变。',
      speechLang: 'zh-CN',
    },
    {
      id: 'cn-idiom-xiongyou',
      subject: 'chinese',
      category: '成语故事 · 有备无患',
      title: '《胸有成竹》：动笔前竹子已在心里',
      svg: svgWrap('画家文同心中先有翠竹再挥毫作画示意图', '#f2fbf5',
        '<circle cx="88" cy="68" r="46" fill="#dcfce7" stroke="#16a34a" stroke-width="2" stroke-dasharray="5 3"/>' +
        '<line x1="88" y1="34" x2="88" y2="102" stroke="#15803d" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M88 52 Q108 42 114 48" fill="none" stroke="#16a34a" stroke-width="3"/>' +
        '<path d="M88 70 Q68 60 62 66" fill="none" stroke="#16a34a" stroke-width="3"/>' +
        '<text x="88" y="128" text-anchor="middle" font-size="11" font-weight="700" fill="#166534">心里早有完整的竹子</text>' +
        '<text x="160" y="72" text-anchor="middle" font-size="20" font-weight="800" fill="#15803d">🖌️→</text>' +
        '<rect x="190" y="24" width="106" height="92" rx="8" fill="#fffef8" stroke="#d4a373" stroke-width="2"/>' +
        '<line x1="242" y1="36" x2="242" y2="104" stroke="#1e293b" stroke-width="4"/>' +
        '<path d="M242 54 Q264 44 270 50" fill="none" stroke="#1e293b" stroke-width="2.5"/>' +
        '<path d="M242 74 Q220 64 214 70" fill="none" stroke="#1e293b" stroke-width="2.5"/>' +
        '<text x="243" y="128" text-anchor="middle" font-size="11" font-weight="700" fill="#57534e">下笔一气呵成！</text>'
      ),
      storyOrContext: '宋代画家文同最擅长画竹子。他在院子里种满翠竹，晴天雨天都细心观察。每次提起毛笔前，整棵竹子挺拔的样子早已清清楚楚长在他心里，所以一挥而就、栩栩如生！好友苏轼称赞他“胸有成竹”。',
      prompt: '今天我们用「胸有成竹」来形容一个人时，是什么意思？',
      options: ['形容一个人刚吃饱了竹笋', '形容一个人心里很紧张、手忙脚乱', '形容做事情之前已经准备充分，心里有周密的计划和十足把握', '形容只会画竹子不会画别的花草'],
      answerIndex: 2,
      hint: '文同之所以能下笔飞快又传神，是因为动手之前，心里早就把全盘计划想清楚、练扎实了！',
      explanation: '无论是上台演讲、下棋还是考试，提前认真准备、想好步骤，上场时就会自信满满、胸有成竹！',
      takeawayTitle: '好词好句百宝箱',
      takeawayText: '✨ 好词积累：【胸有成竹】【栩栩如生】【一气呵成】\n📝 佳句模仿：因为提前练习了十几遍，轮到她上台演讲时，她面带微笑、胸有成竹。',
      speechText: '胸有成竹形容做事情之前已经准备充分，心里有了十足的把握。',
      speechLang: 'zh-CN',
    },
    {
      id: 'cn-idiom-wenji',
      subject: 'chinese',
      category: '成语故事 · 勤奋刻苦',
      title: '《闻鸡起舞》：晨光里的剑影',
      svg: svgWrap('清晨朝阳与公鸡啼鸣少年早起练剑读书示意图', '#fff8ed',
        '<circle cx="268" cy="42" r="24" fill="#fde047"/><circle cx="268" cy="42" r="17" fill="#f97316"/>' +
        '<path d="M12 114 Q160 96 308 114 L308 136 L12 136 Z" fill="#bbf7d0"/>' +
        '<circle cx="66" cy="84" r="14" fill="#ef4444"/><polygon points="80,82 90,85 80,88" fill="#f59e0b"/>' +
        '<path d="M60 70 Q66 60 72 70" fill="#dc2626"/>' +
        '<text x="72" y="54" text-anchor="middle" font-size="12" font-weight="800" fill="#b45309">喔喔喔~</text>' +
        '<circle cx="168" cy="64" r="12" fill="#fed7aa" stroke="#9a3412" stroke-width="2"/>' +
        '<rect x="158" y="76" width="20" height="30" rx="6" fill="#3b82f6"/>' +
        '<line x1="178" y1="82" x2="216" y2="54" stroke="#64748b" stroke-width="3.5" stroke-linecap="round"/>' +
        '<text x="168" y="126" text-anchor="middle" font-size="12" font-weight="700" fill="#166534">天刚亮听鸡鸣就起床苦练本领</text>'
      ),
      storyOrContext: '晋代青年祖逖和好友刘琨立志报效国家。每天天还没亮，一听到公鸡“喔喔”打鸣，祖逖就立刻叫醒好友，两人来到院子里迎着晨风刻苦练剑、朗读诗书，寒冬酷暑从不间断，最终都成了栋梁之才。',
      prompt: '成语「闻鸡起舞」里的“闻”是“听见”的意思，这个成语赞美了什么品质？',
      options: ['喜欢养小动物的爱心', '珍惜时间、持之以恒勤奋锻炼与学习的精神', '听到音乐就喜欢跳舞的爱好', '晚上睡不着觉的习惯'],
      answerIndex: 1,
      hint: '古文里“闻”常常表示“听见”（如耳闻）。每天清晨听见鸡叫就早起苦练，一年四季不偷懒！',
      explanation: '「闻鸡起舞」里的“闻”是听见，“舞”是挥剑练习。它用来称赞有志气的人珍惜清晨好时光，及时奋发努力！',
      takeawayTitle: '好词好句百宝箱',
      takeawayText: '✨ 好词积累：【闻鸡起舞】【持之以恒】【天道酬勤】\n📝 佳句模仿：“一日之计在于晨”，我们要学习古人闻鸡起舞的精神，珍惜每天清晨的好时光。',
      speechText: '闻鸡起舞赞美有志气的人珍惜清晨时光，持之以恒勤奋刻苦。',
      speechLang: 'zh-CN',
    },
    {
      id: 'cn-words-spring',
      subject: 'chinese',
      category: '好词好句工坊 · 拟人修辞魔法',
      title: '让大自然“活”起来的拟人句',
      svg: svgWrap('春风吹拂柳枝发芽与桃花笑脸示意图', '#f4fcf6',
        '<path d="M26 52 Q72 36 118 52" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M18 68 Q68 54 108 68" fill="none" stroke="#7dd3fc" stroke-width="2.5" stroke-linecap="round"/>' +
        '<text x="68" y="34" text-anchor="middle" font-size="12" font-weight="700" fill="#0284c7">温柔春风拂过~</text>' +
        '<path d="M164 20 Q150 68 144 114" fill="none" stroke="#22c55e" stroke-width="3"/>' +
        '<path d="M184 20 Q174 72 170 116" fill="none" stroke="#16a34a" stroke-width="3"/>' +
        '<ellipse cx="152" cy="64" rx="4" ry="8" fill="#4ade80"/><ellipse cx="174" cy="82" rx="4" ry="8" fill="#4ade80"/>' +
        '<circle cx="256" cy="70" r="26" fill="#fbcfe8" stroke="#ec4899" stroke-width="2"/>' +
        '<circle cx="248" cy="65" r="2.5" fill="#831843"/><circle cx="264" cy="65" r="2.5" fill="#831843"/>' +
        '<path d="M248 76 Q256 84 264 76" fill="none" stroke="#be185d" stroke-width="2.5" stroke-linecap="round"/>' +
        '<text x="256" y="114" text-anchor="middle" font-size="12" font-weight="700" fill="#be185d">桃花笑红了脸</text>'
      ),
      storyOrContext: '读读这句优美的春景佳句：「春风像一位温柔的画家，轻轻一吹，柳树吐出了嫩绿的新芽，粉红的桃花笑红了脸。」把桃花写成会“笑红脸”的小朋友，这就是有趣的【拟人】修辞！',
      prompt: '下面哪一个句子也使用了【拟人】魔法，让景物像人一样有动作和心情？',
      options: ['今天天气真晴朗，公园里开了好多花。', '欢快的小溪一路唱着歌，蹦蹦跳跳地奔向大海的怀抱。', '圆圆的太阳挂在天空中，非常明亮。', '我有三本彩色的童话故事书。'],
      answerIndex: 1,
      hint: '找找看：哪句话里的景物会像小朋友一样“唱歌”和“蹦蹦跳跳”？',
      explanation: '“小溪一路唱着歌、蹦蹦跳跳奔向大海的怀抱”赋予了小溪人的歌声与动作，读起来画面立刻活灵活现，比普通叙述生动得多！',
      takeawayTitle: '好词好句百宝箱',
      takeawayText: '✨ 春日四字好词：【生机勃勃】【万紫千红】【春暖花开】\n📝 写作小妙招：写花草、风儿、小溪时，给它们加上人的动作（笑、眨眼、唱歌、跳舞），句子立刻亮晶晶！',
      speechText: '春风像一位温柔的画家，轻轻一吹，柳树吐出了嫩绿的新芽，粉红的桃花笑红了脸。',
      speechLang: 'zh-CN',
    },
    {
      id: 'cn-words-stars',
      subject: 'chinese',
      category: '好词好句工坊 · 比喻修辞魔法',
      title: '夜空像天鹅绒，星星像碎钻石',
      svg: svgWrap('深蓝夜空弯月小船与闪亮星星示意图', '#0f172a',
        '<rect x="6" y="6" width="308" height="128" rx="12" fill="#1e1b4b"/>' +
        '<path d="M88 34 A28 28 0 1 0 116 78 A22 22 0 1 1 88 34 Z" fill="#fde047"/>' +
        [[46, 38], [156, 32], [204, 56], [254, 34], [278, 76], [174, 94], [52, 96], [234, 102]].map(([x, y], i) =>
          `<circle cx="${x}" cy="${y}" r="${i % 2 === 0 ? 3.2 : 2.2}" fill="#fef08a"/>`
        ).join('') +
        '<text x="190" y="122" text-anchor="middle" font-size="12" font-weight="700" fill="#e0e7ff">✨ 繁星点点 · 皓月当空</text>'
      ),
      storyOrContext: '品读佳句：「夏夜的天空像一块深蓝色的天鹅绒，满天亮晶晶的星星仿佛撒在上面的碎钻石。」好的【比喻句】要抓住两个事物最相似的特点（形状、颜色或光泽）。',
      prompt: '请你也当小作家：给图中「弯弯的月牙」选一个最贴切、最优美的比喻句！',
      options: ['弯弯的月牙像一只金色的小船，静静地摇在深蓝的夜空里。', '弯弯的月牙像一个正方形的大书包。', '弯弯的月牙比太阳暗一点。', '弯弯的月牙好像快要下雨了。'],
      answerIndex: 0,
      hint: '注意啦：有“好像”不一定就是比喻句（比如“好像要下雨”只是猜测）！真正的比喻要把月牙比作形状、颜色相似的另一种事物。',
      explanation: '弯弯的月牙和金色的小船在形状（两头尖尖弯弯）和色彩上都十分相似，想象夜空是海洋、月牙是小船，意境优美极了！',
      takeawayTitle: '好词好句百宝箱',
      takeawayText: '✨ 夜空四字好词：【繁星点点】【皓月当空】【夜幕降临】\n📝 佳句收藏：弯弯的月牙像一只金色的小船，载着甜甜的梦摇进深蓝的夜空。',
      speechText: '夏夜的天空像一块深蓝色的天鹅绒，满天亮晶晶的星星仿佛撒在上面的碎钻石。',
      speechLang: 'zh-CN',
    },
    {
      id: 'cn-words-autumn',
      subject: 'chinese',
      category: '好词好句工坊 · 五感写景法',
      title: '看得见又闻得到的秋日果园',
      svg: svgWrap('秋天果园红苹果与小灯笼柿子飘香示意图', '#fffaf0',
        '<rect x="64" y="80" width="16" height="42" fill="#78350f"/>' +
        '<circle cx="72" cy="54" r="34" fill="#86efac" stroke="#16a34a" stroke-width="2"/>' +
        '<circle cx="58" cy="48" r="8" fill="#ef4444"/><circle cx="84" cy="44" r="8" fill="#ef4444"/><circle cx="72" cy="66" r="8" fill="#dc2626"/>' +
        '<rect x="218" y="80" width="16" height="42" fill="#78350f"/>' +
        '<circle cx="226" cy="54" r="34" fill="#fde68a" stroke="#d97706" stroke-width="2"/>' +
        '<circle cx="212" cy="48" r="8" fill="#f97316"/><circle cx="238" cy="50" r="8" fill="#ea580c"/><circle cx="225" cy="68" r="8" fill="#f97316"/>' +
        '<path d="M124 62 Q150 48 176 62" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 3"/>' +
        '<text x="150" y="48" text-anchor="middle" font-size="12" font-weight="700" fill="#b45309">甜甜果香~</text>' +
        '<text x="160" y="128" text-anchor="middle" font-size="12" font-weight="700" fill="#92400e">🍎 红彤彤 · 🍊 小灯笼 · 👃 果香扑鼻</text>'
      ),
      storyOrContext: '读读这段写秋天的美文：「秋风掠过果园，红彤彤的苹果挤弯了树枝，黄澄澄的柿子像一盏盏小灯笼，空气里飘满了甜甜的果香。」',
      prompt: '这段好句除了用眼睛看到颜色和形状，还调动了哪种感官，让读者仿佛身临其境？',
      options: ['听觉（听到了打雷的声音）', '触觉（摸到了冰凉的雪花）', '嗅觉（鼻子闻到了空气里甜甜的果香）', '什么感官也没用'],
      answerIndex: 2,
      hint: '读读最后半句：“空气里飘满了甜甜的果香”，是用哪个器官感受到的呢？',
      explanation: '很多同学写景只写眼睛看到的。如果加上鼻子闻到的香味（嗅觉）、耳朵听到的风声鸟鸣（听觉），作文立刻就立体鲜活啦！',
      takeawayTitle: '好词好句百宝箱',
      takeawayText: '✨ 秋日四字好词：【硕果累累】【秋高气爽】【果香扑鼻】\n📝 五感写作秘诀：眼睛看颜色 + 动作写神态（挤弯树枝）+ 鼻子闻香气 = 满分写景段！',
      speechText: '秋风掠过果园，红彤彤的苹果挤弯了树枝，黄澄澄的柿子像一盏盏小灯笼，空气里飘满了甜甜的果香。',
      speechLang: 'zh-CN',
    },
    {
      id: 'cn-words-rain',
      subject: 'chinese',
      category: '好词好句工坊 · 动词点亮画面',
      title: '雨后彩虹与荷叶上的小水珠',
      svg: svgWrap('雨过天晴彩虹横跨蓝天与荷叶晶莹水珠示意图', '#f0fdfa',
        '<path d="M36 98 A92 76 0 0 1 220 98" fill="none" stroke="#ef4444" stroke-width="5"/>' +
        '<path d="M44 98 A84 68 0 0 1 212 98" fill="none" stroke="#facc15" stroke-width="5"/>' +
        '<path d="M52 98 A76 60 0 0 1 204 98" fill="none" stroke="#22c55e" stroke-width="5"/>' +
        '<path d="M60 98 A68 52 0 0 1 196 98" fill="none" stroke="#3b82f6" stroke-width="5"/>' +
        '<ellipse cx="252" cy="96" rx="48" ry="22" fill="#22c55e" stroke="#15803d" stroke-width="2"/>' +
        '<circle cx="240" cy="92" r="7" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.5"/>' +
        '<circle cx="264" cy="96" r="5" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.5"/>' +
        '<circle cx="242" cy="90" r="2" fill="#fff"/>'
      ),
      storyOrContext: '好文章离不开精准活泼的动词！请读：「阵雨刚停，太阳公公从云朵后探出脑袋，一道七色彩虹横跨在蓝天上，碧绿荷叶上的小水珠骨碌碌（　　）来（　　）去，像一颗颗晶莹剔透的珍珠。」',
      prompt: '括号里填入哪一个动词，最能写出圆圆的小水珠在荷叶上调皮移动的样子？',
      options: ['走来走去', '滚来滚去', '飞来飞去', '站来站去'],
      answerIndex: 1,
      hint: '荷叶上的水珠是圆溜溜的，配合“骨碌碌”的声音，像小弹珠一样怎样移动？',
      explanation: '太阳“探”出脑袋、彩虹“横跨”蓝天、水珠骨碌碌“滚”来“滚”去——三个精准的动词把雨后初晴的画面写得灵动极了！',
      takeawayTitle: '好词好句百宝箱',
      takeawayText: '✨ 好词积累：【雨过天晴】【晶莹剔透】【五彩缤纷】\n📝 佳句收藏：碧绿荷叶上的小水珠骨碌碌滚来滚去，像一颗颗晶莹剔透的珍珠。',
      speechText: '阵雨刚停，太阳公公从云朵后探出脑袋，一道七色彩虹横跨在蓝天上，荷叶上的小水珠骨碌碌滚来滚去，像晶莹剔透的珍珠。',
      speechLang: 'zh-CN',
    },
    {
      id: 'cn-fable-monkey',
      subject: 'chinese',
      category: '趣味故事 · 专心致志',
      title: '《小猴子下山》：为什么两手空空？',
      svg: svgWrap('小猴子下山扔玉米桃子西瓜追小兔空手回家示意图', '#fffdf4',
        [
          { x: 24, bg: '#fef08a', label: '①掰玉米' },
          { x: 96, bg: '#fbcfe8', label: '②扔玉米摘桃' },
          { x: 176, bg: '#bbf7d0', label: '③扔桃抱西瓜' },
          { x: 252, bg: '#e2e8f0', label: '④追兔空手归' },
        ].map((item) =>
          `<rect x="${item.x}" y="42" width="60" height="58" rx="10" fill="${item.bg}" stroke="#94a3b8" stroke-width="1.5"/>` +
          `<text x="${item.x + 30}" y="75" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1e293b">${item.label}</text>`
        ).join('') +
        '<text x="88" y="75" text-anchor="middle" font-size="14" font-weight="800" fill="#64748b">→</text>' +
        '<text x="166" y="75" text-anchor="middle" font-size="14" font-weight="800" fill="#64748b">→</text>' +
        '<text x="244" y="75" text-anchor="middle" font-size="14" font-weight="800" fill="#64748b">→</text>' +
        '<text x="160" y="26" text-anchor="middle" font-size="12" font-weight="700" fill="#92400e">见一样爱一样，丢一样换一样……</text>'
      ),
      storyOrContext: '小猴子下山来：走到玉米地掰了大玉米；看到桃树就扔了玉米去摘桃子；看到西瓜地又扔了桃子去抱大西瓜；最后看见蹦蹦跳跳的小白兔，又扔掉西瓜去追小兔。小兔跑进树林不见了，小猴子只好两手空空回家去。',
      prompt: '这个有趣的故事想提醒小朋友做事情要怎样？',
      options: ['下山的时候要带一个大麻袋把所有东西都装走', '看见小白兔千万不要追', '做事情要目标明确、专心致志、有始有终，不能三心二意', '西瓜没有玉米好吃'],
      answerIndex: 2,
      hint: '小猴子其实每一样好东西都拿到了手，为什么最后一样也没带回家呢？',
      explanation: '小猴子做事三心二意，总是“见异思迁”，没有把一件事坚持做完。无论看书、练字还是做题，专心做好眼前的事才能满载而归！',
      takeawayTitle: '好词好句百宝箱',
      takeawayText: '✨ 好词对比：正面【专心致志】【全神贯注】【有始有终】 vs 反面【三心二意】\n📝 佳句模仿：写作业时我们要专心致志、有始有终，可不能像小猴子下山那样三心二意。',
      speechText: '小猴子下山做事三心二意，最后两手空空。我们要学会专心致志、有始有终。',
      speechLang: 'zh-CN',
    },

    // ==================== 3. KET 趣味英语 (15 题) ====================
    {
      id: 'ket-sign-zoo',
      subject: 'english',
      category: 'KET 路牌告示 (Part 1)',
      title: 'Zoo Notice · 动物园英文告示牌',
      svg: svgWrap('Zoo Notice Please do not feed the monkeys Cafe open 10 to 17', '#f7fee7',
        '<rect x="44" y="18" width="232" height="104" rx="12" fill="#fef9c3" stroke="#ca8a04" stroke-width="3"/>' +
        '<rect x="56" y="28" width="208" height="24" rx="6" fill="#15803d"/>' +
        '<text x="160" y="45" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">🐒 CITY ZOO NOTICE</text>' +
        '<text x="160" y="74" text-anchor="middle" font-size="14" font-weight="800" fill="#b91c1c">Please do NOT feed</text>' +
        '<text x="160" y="92" text-anchor="middle" font-size="14" font-weight="800" fill="#b91c1c">the monkeys!</text>' +
        '<text x="160" y="112" text-anchor="middle" font-size="11.5" font-weight="700" fill="#3f6212">Zoo Café open: 10:00 – 17:00</text>'
      ),
      storyOrContext: '剑桥 KET 阅读第一部分最爱考生活中的真实英文告示牌！仔细阅读上面动物园木牌上的英文句子。',
      prompt: 'What does this zoo notice tell visitors?（这块告示牌告诉游客什么？）',
      options: [
        'You can buy monkey food at the Zoo Café.',
        'Visitors must not give any food to the monkeys.',
        'You can only see the monkeys after 17:00.',
        'The Zoo Café is closed today.',
      ],
      answerIndex: 1,
      hint: '抓住核心词：feed 表示“喂食”，do NOT feed = 不要喂食（等于 must not give food）！',
      explanation: '“Please do not feed the monkeys” 意思是“请勿投喂猴子”，在 KET 考试中常同义替换为 “Visitors must not give food to the monkeys”。',
      takeawayTitle: 'KET 满分锦囊',
      takeawayText: '🔑 KET 高频同义替换：do not = must not（禁止）；feed = give food to（喂食）。\n📚 核心词汇：notice（告示）、visitor（游客）、feed（喂养）。',
      speechText: 'City Zoo Notice. Please do not feed the monkeys! Zoo Cafe open ten to seventeen.',
      speechLang: 'en-GB',
    },
    {
      id: 'ket-sign-pool',
      subject: 'english',
      category: 'KET 路牌告示 (Part 1)',
      title: 'Swimming Pool Rule · 游泳馆规则牌',
      svg: svgWrap('Swimming pool sign Children under 9 must swim with an adult', '#eff6ff',
        '<rect x="38" y="20" width="244" height="100" rx="12" fill="#fff" stroke="#0284c7" stroke-width="3"/>' +
        '<rect x="50" y="30" width="220" height="24" rx="6" fill="#0284c7"/>' +
        '<text x="160" y="47" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">🏊 SUNNY SWIMMING POOL</text>' +
        '<text x="160" y="76" text-anchor="middle" font-size="14" font-weight="800" fill="#0f172a">Children under 9</text>' +
        '<text x="160" y="96" text-anchor="middle" font-size="14" font-weight="800" fill="#0369a1">must swim with an adult.</text>'
      ),
      storyOrContext: '周末去游泳馆，入口处挂着一块蓝色英文安全提示牌：Children under 9 must swim with an adult.',
      prompt: 'Who needs an adult with them in the swimming pool?',
      options: [
        'An 8-year-old boy',
        'A 9-year-old girl',
        'A 12-year-old student',
        'Every student from school',
      ],
      answerIndex: 0,
      hint: 'KET 数字陷阱题！under 9 表示“小于 9 岁（不含 9 岁）”，adult 表示“成年人/家长”！',
      explanation: 'under 9 指未满 9 岁（8 岁及以下），9 岁已经满 9 了不算 under 9！所以 8 岁的小男孩（An 8-year-old boy）必须有大人陪同下水。',
      takeawayTitle: 'KET 满分锦囊',
      takeawayText: '🔑 KET 数字考点：under 9 = 8 岁及以下（不含 9）；over 10 = 10 岁以上。\n📚 核心词汇：adult（成年人）、must（必须）。',
      speechText: 'Sunny Swimming Pool. Children under nine must swim with an adult.',
      speechLang: 'en-GB',
    },
    {
      id: 'ket-sign-library',
      subject: 'english',
      category: 'KET 路牌告示 (Part 1)',
      title: 'Library Poster · 图书馆太空书签海报',
      svg: svgWrap('School Library Return books on Friday and get a free space bookmark', '#f5f3ff',
        '<rect x="34" y="18" width="252" height="104" rx="12" fill="#ede9fe" stroke="#7c3aed" stroke-width="2.5"/>' +
        '<text x="160" y="44" text-anchor="middle" font-size="13" font-weight="800" fill="#5b21b6">📚 SCHOOL LIBRARY FRIDAY</text>' +
        '<text x="160" y="68" text-anchor="middle" font-size="13.5" font-weight="700" fill="#1e1b4b">Return your books this Friday</text>' +
        '<text x="160" y="88" text-anchor="middle" font-size="13.5" font-weight="800" fill="#6d28d9">and get a FREE space bookmark! 🚀</text>' +
        '<text x="160" y="110" text-anchor="middle" font-size="11" fill="#4c1d95">Open: 8:30 a.m. – 4:30 p.m.</text>'
      ),
      storyOrContext: '学校图书馆贴出了一张紫色海报：Return your books this Friday and get a FREE space bookmark!',
      prompt: 'How can a student get a space bookmark without paying?',
      options: [
        'By buying two new books on Monday',
        'By visiting the library after 5:00 p.m.',
        'By bringing borrowed books back on Friday',
        'By drawing a picture of a rocket',
      ],
      answerIndex: 2,
      hint: 'return books = 把借的书还回来（bring books back）；free = 免费的（without paying）！',
      explanation: '海报写着本周五归还图书即可免费获得一枚太空书签！KET 常把 “return books” 替换为 “bring books back”，把 “free” 替换为 “without paying”。',
      takeawayTitle: 'KET 满分锦囊',
      takeawayText: '🔑 KET 高频同义替换：free = without paying / at no cost（免费）；return = bring/give back（归还）。\n📚 核心词汇：bookmark（书签）、borrow（借入）。',
      speechText: 'Return your books this Friday and get a free space bookmark!',
      speechLang: 'en-GB',
    },
    {
      id: 'ket-sign-trip',
      subject: 'english',
      category: 'KET 路牌告示 (Part 1)',
      title: 'School Trip Note · 科学研学通知单',
      svg: svgWrap('Science Trip bus leaves at 8 30 am Bring a raincoat and packed lunch', '#f0fdf4',
        '<rect x="32" y="18" width="256" height="104" rx="12" fill="#fff" stroke="#16a34a" stroke-width="2.5"/>' +
        '<rect x="44" y="28" width="232" height="22" rx="6" fill="#16a34a"/>' +
        '<text x="160" y="43" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">🚌 CLASS 3 SCIENCE TRIP</text>' +
        '<text x="160" y="68" text-anchor="middle" font-size="13" font-weight="700" fill="#1e293b">School bus leaves at 8:30 a.m.</text>' +
        '<text x="160" y="90" text-anchor="middle" font-size="13.5" font-weight="800" fill="#15803d">Bring a raincoat and packed lunch!</text>' +
        '<text x="160" y="110" text-anchor="middle" font-size="11" fill="#475569">Meet at the school gate at 8:15 a.m.</text>'
      ),
      storyOrContext: '三年级要去参加科学研学旅行啦！老师在班级告示栏贴了这张英文通知。',
      prompt: 'What must students take with them on the trip?',
      options: [
        'Money to buy lunch on the bus',
        'Both a raincoat and something to eat for lunch',
        'Only an umbrella, no food needed',
        'Their bicycles to ride to the museum',
      ],
      answerIndex: 1,
      hint: '看绿色粗体字：Bring a raincoat（雨衣）and packed lunch（自带午餐盒）！',
      explanation: '“Bring a raincoat and packed lunch” 要求同学们同时带上雨衣和自带午餐。注意发车时间是上午 8:30（a.m. 是上午，p.m. 是下午）。',
      takeawayTitle: 'KET 满分锦囊',
      takeawayText: '🔑 KET 必备词组：packed lunch（自带便当午餐）、raincoat（雨衣）、leave at 8:30 a.m.（上午八点半出发）。',
      speechText: 'School bus leaves at eight thirty a m. Bring a raincoat and packed lunch!',
      speechLang: 'en-GB',
    },
    {
      id: 'ket-chat-museum',
      subject: 'english',
      category: 'KET 情景交际 · 提建议',
      title: 'Weekend Plan · 周末相约科技馆',
      svg: svgWrap('Dialogue bubble How about going to the science museum this Saturday', '#fffbeb',
        '<rect x="18" y="20" width="214" height="52" rx="14" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>' +
        '<text x="125" y="42" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1e3a8a">Mia: How about going to the</text>' +
        '<text x="125" y="60" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1e3a8a">science museum this Saturday?</text>' +
        '<rect x="106" y="82" width="196" height="42" rx="14" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>' +
        '<text x="204" y="108" text-anchor="middle" font-size="14" font-weight="800" fill="#166534">Ben: ____________!</text>'
      ),
      storyOrContext: '在 KET 口语和阅读对话题中，“How about doing...?”（去……怎么样？）是最常考的提建议句型！',
      prompt: 'Choose the best answer for Ben: "— How about going to the science museum this Saturday? — ______"',
      options: [
        'That sounds great!',
        'Next to the post office.',
        'Two hours ago.',
        'Yes, I did.',
      ],
      answerIndex: 0,
      hint: 'Mia 是在邀请/提议“周六一起去科技馆怎么样？”，Ben 应该回应这个主意棒不棒！',
      explanation: '回应 “How about + V-ing...?” 或 “Shall we...?” 的提议时，最地道的赞同回答就是 “That sounds great!” / “Good idea!”。',
      takeawayTitle: 'KET 满分锦囊',
      takeawayText: '🔑 KET 提建议三大黄金句型：\n① How about / What about going...?（注意后面动词加 -ing！）\n② Shall we go...? / ③ Let’s go...!\n赞同回答：That sounds great! / Good idea!',
      speechText: 'How about going to the science museum this Saturday? That sounds great!',
      speechLang: 'en-GB',
    },
    {
      id: 'ket-chat-price',
      subject: 'english',
      category: 'KET 情景交际 · 商店问价',
      title: 'At the Sports Shop · 滑板多少钱？',
      svg: svgWrap('Sports shop skateboard price tag 15 pounds dialogue', '#fdf4ff',
        '<rect x="22" y="22" width="196" height="46" rx="12" fill="#fae8ff" stroke="#a21caf" stroke-width="2"/>' +
        '<text x="120" y="42" text-anchor="middle" font-size="12" font-weight="700" fill="#701a75">Excuse me, how much is</text>' +
        '<text x="120" y="58" text-anchor="middle" font-size="12" font-weight="700" fill="#701a75">this blue skateboard?</text>' +
        '<rect x="234" y="34" width="68" height="44" rx="10" fill="#3b82f6"/>' +
        '<circle cx="248" cy="86" r="7" fill="#334155"/><circle cx="288" cy="86" r="7" fill="#334155"/>' +
        '<text x="268" y="61" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">£15</text>' +
        '<rect x="74" y="88" width="144" height="34" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>' +
        '<text x="146" y="110" text-anchor="middle" font-size="13" font-weight="800" fill="#92400e">Shopkeeper: ______</text>'
      ),
      storyOrContext: '在英国运动用品店里，标价牌上的符号 “£” 读作 pound（英镑）。看看顾客是怎么礼貌询问价格的！',
      prompt: 'Choose the right reply: "— Excuse me, how much is this blue skateboard? — ______"',
      options: [
        'At half past four.',
        'There are three skateboards.',
        "It's fifteen pounds.",
        "You're welcome.",
      ],
      answerIndex: 2,
      hint: 'How much 问的是“多少钱”，看右边蓝色滑板上的价格标签 £15！',
      explanation: 'How much 询问价格（How many 询问可数物品的数量）；£15 用英语表达就是 “fifteen pounds”！',
      takeawayTitle: 'KET 满分锦囊',
      takeawayText: '🔑 区分双胞胎：How much...?（问价格/不可数多少） vs How many...?（问可数数量）。\n📚 货币词汇：pound (£ 英镑)、dollar ($ 美元)、pence (p 便士)。',
      speechText: "Excuse me, how much is this blue skateboard? It's fifteen pounds.",
      speechLang: 'en-GB',
    },
    {
      id: 'ket-chat-borrow',
      subject: 'english',
      category: 'KET 情景交际 · 礼貌借物',
      title: 'Art Class · 美术课礼貌借彩笔',
      svg: svgWrap('Art class dialogue May I borrow your coloured pencils', '#f0fdfa',
        '<rect x="20" y="24" width="212" height="48" rx="12" fill="#ccfbf1" stroke="#0d9488" stroke-width="2"/>' +
        '<text x="126" y="45" text-anchor="middle" font-size="12.5" font-weight="700" fill="#115e59">May I borrow your coloured</text>' +
        '<text x="126" y="62" text-anchor="middle" font-size="12.5" font-weight="700" fill="#115e59">pencils, please? 🖍️</text>' +
        '<rect x="116" y="84" width="184" height="38" rx="12" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>' +
        '<text x="208" y="108" text-anchor="middle" font-size="13.5" font-weight="800" fill="#854d0e">Lucy: ____________</text>'
      ),
      storyOrContext: '美术课上忘了带彩笔，用 “May I borrow..., please?” 或 “Can I borrow...?” 向同桌借东西最有礼貌啦！',
      prompt: 'Lucy is happy to lend her pencils. What does she say?',
      options: [
        'Never mind, I am late.',
        'Sure, here you are!',
        'No, it is on Tuesday.',
        'Nice to meet you too.',
      ],
      answerIndex: 1,
      hint: '把东西递给别人时，英语里最常说的那句“当然可以，给你！”是什么？',
      explanation: '“Sure, here you are!” / “Of course, here you go!” 是把物品递给对方时最自然地道的口语表达。',
      takeawayTitle: 'KET 满分锦囊',
      takeawayText: '🔑 KET 借还固定搭配：borrow sth. from sb.（向某人借入） vs lend sth. to sb.（借出给某人）。\n递东西口语：Here you are!（给你！）',
      speechText: 'May I borrow your coloured pencils, please? Sure, here you are!',
      speechLang: 'en-GB',
    },
    {
      id: 'ket-map-between',
      subject: 'english',
      category: 'KET 方位介词 · 城市街景地图',
      title: 'Town Map · 书店在哪里？',
      svg: svgWrap('Street map showing Bookshop between Cinema and Bakery', '#fff9f2',
        '<line x1="16" y1="106" x2="304" y2="106" stroke="#94a3b8" stroke-width="8"/>' +
        '<rect x="24" y="36" width="80" height="62" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>' +
        '<text x="64" y="64" text-anchor="middle" font-size="16">🎬</text>' +
        '<text x="64" y="86" text-anchor="middle" font-size="12" font-weight="800" fill="#1e40af">CINEMA</text>' +
        '<rect x="118" y="30" width="84" height="68" rx="8" fill="#fef08a" stroke="#ca8a04" stroke-width="2.5"/>' +
        '<text x="160" y="60" text-anchor="middle" font-size="17">📖</text>' +
        '<text x="160" y="84" text-anchor="middle" font-size="12" font-weight="800" fill="#854d0e">BOOKSHOP</text>' +
        '<rect x="216" y="36" width="80" height="62" rx="8" fill="#fce7f3" stroke="#db2777" stroke-width="2"/>' +
        '<text x="256" y="64" text-anchor="middle" font-size="16">🥐</text>' +
        '<text x="256" y="86" text-anchor="middle" font-size="12" font-weight="800" fill="#9d174d">BAKERY</text>'
      ),
      storyOrContext: '看看街道地图：左边是电影院（Cinema），右边是面包店（Bakery），黄色的书店（Bookshop）正好夹在它们两个中间！',
      prompt: 'Fill in the blank: "The bookshop is ______ the cinema and the bakery."',
      options: ['behind', 'between', 'under', 'inside'],
      answerIndex: 1,
      hint: '看到句子后面的 “... A and B”（在 A 和 B 之间），哪个方位介词专门和 and 搭配？',
      explanation: 'between A and B 表示“在 A 和 B 两者之间”！而 behind 是“在后面”，opposite 是“在对面”，next to 是“紧挨着”。',
      takeawayTitle: 'KET 满分锦囊',
      takeawayText: '🔑 KET 指路四大方位介词：\nbetween A and B（在A和B之间）、next to（紧挨着）、opposite（在马路对面）、in front of（在……前面）。',
      speechText: 'The bookshop is between the cinema and the bakery.',
      speechLang: 'en-GB',
    },
    {
      id: 'ket-time-quarter',
      subject: 'english',
      category: 'KET 时间表达 · 听力钟表题',
      title: 'Quarter to Eight · 到底几点啦？',
      svg: svgWrap('Clock showing 7 45 quarter to eight', '#f8fafc',
        '<circle cx="96" cy="70" r="48" fill="#fff" stroke="#1e293b" stroke-width="3.5"/>' +
        '<text x="96" y="36" text-anchor="middle" font-size="11" font-weight="800" fill="#334155">12</text>' +
        '<text x="132" y="74" text-anchor="middle" font-size="11" font-weight="800" fill="#334155">3</text>' +
        '<text x="96" y="112" text-anchor="middle" font-size="11" font-weight="800" fill="#334155">6</text>' +
        '<text x="60" y="74" text-anchor="middle" font-size="11" font-weight="800" fill="#ef4444">9</text>' +
        '<line x1="96" y1="70" x2="66" y2="70" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>' +
        '<line x1="96" y1="70" x2="74" y2="86" stroke="#1e293b" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="96" cy="70" r="3.5" fill="#1e293b"/>' +
        '<rect x="164" y="34" width="136" height="72" rx="12" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/>' +
        '<text x="232" y="62" text-anchor="middle" font-size="13" font-weight="800" fill="#1d4ed8">quarter to eight</text>' +
        '<text x="232" y="86" text-anchor="middle" font-size="11.5" fill="#1e40af">差一刻（15分）到 8 点</text>'
      ),
      storyOrContext: 'KET 听力最喜欢考英式时间表达！quarter 是“一刻钟（15 分钟）”。妈妈催促道：“Hurry up! It’s quarter to eight. School starts at 8:00!”',
      prompt: 'What time is "quarter to eight"?',
      options: ['8:15', '8:45', '7:45', '7:15'],
      answerIndex: 2,
      hint: '注意介词是 to（还差……到）而不是 past（过了……）！差 15 分钟到 8 点，现在是 7 点几分？',
      explanation: 'quarter past eight 是 8:15（八点过一刻）；quarter to eight 是“差 15 分钟到 8 点”，也就是 7:45！',
      takeawayTitle: 'KET 满分锦囊',
      takeawayText: '🔑 KET 钟表速记口诀：\npast 是“过”，to 是“差”；half past seven = 7:30，quarter past seven = 7:15，quarter to eight = 7:45！',
      speechText: "Hurry up! It's quarter to eight. School starts at eight o'clock.",
      speechLang: 'en-GB',
    },
    {
      id: 'ket-comp-whale',
      subject: 'english',
      category: 'KET 核心语法 · 形容词比较级',
      title: 'Ocean Giants · 蓝鲸与海豚比大小',
      svg: svgWrap('Blue whale 30 metres compared with dolphin 3 metres', '#ecfeff',
        '<ellipse cx="114" cy="68" rx="84" ry="30" fill="#3b82f6"/>' +
        '<polygon points="24,68 8,50 12,86" fill="#2563eb"/>' +
        '<circle cx="174" cy="62" r="3" fill="#fff"/>' +
        '<text x="114" y="72" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">🐋 Blue Whale (30m)</text>' +
        '<ellipse cx="262" cy="72" rx="28" ry="12" fill="#38bdf8"/>' +
        '<polygon points="232,72 222,63 224,81" fill="#0284c7"/>' +
        '<text x="262" y="106" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0369a1">🐬 Dolphin (3m)</text>'
      ),
      storyOrContext: '海洋科普卡：一头蓝鲸长达 30 米，而海豚大约 3 米长。在英语里两者作比较看到标志词 “than”（比），形容词要变身为【比较级】！',
      prompt: 'Choose the correct word: "A blue whale is much ______ than a dolphin."',
      options: ['big', 'bigger', 'biggest', 'more big'],
      answerIndex: 1,
      hint: '看到句子里的 than 要用 -er 比较级；而且 big 是“辅音+短元音+辅音”结尾，变比较级要先双写 g！',
      explanation: '句中有比较标志词 than，要用比较级；big 双写末尾字母 g 再加 -er 变成 bigger！（最高级则是 the biggest）。',
      takeawayTitle: 'KET 满分锦囊',
      takeawayText: '🔑 KET 比较级双写三兄弟：big → bigger（更大）、hot → hotter（更热）、thin → thinner（更瘦）！看到 than 就找 -er / more！',
      speechText: 'A blue whale is much bigger than a dolphin.',
      speechLang: 'en-GB',
    },
    {
      id: 'ket-qword-whose',
      subject: 'english',
      category: 'KET 疑问词辨析 · 失物招领',
      title: 'Lost & Found · 这是谁的红书包？',
      svg: svgWrap('Red backpack with name tag Emma beside desk', '#fff7ed',
        '<rect x="54" y="34" width="66" height="74" rx="18" fill="#ef4444" stroke="#b91c1c" stroke-width="2.5"/>' +
        '<rect x="66" y="64" width="42" height="32" rx="8" fill="#fca5a5"/>' +
        '<rect x="114" y="48" width="48" height="22" rx="5" fill="#fef08a" stroke="#ca8a04" stroke-width="1.5"/>' +
        '<text x="138" y="63" text-anchor="middle" font-size="11" font-weight="800" fill="#854d0e">Emma’s</text>' +
        '<rect x="184" y="38" width="114" height="68" rx="12" fill="#fff" stroke="#ea580c" stroke-width="2"/>' +
        '<text x="241" y="64" text-anchor="middle" font-size="13" font-weight="800" fill="#9a3412">______ backpack?</text>' +
        '<text x="241" y="88" text-anchor="middle" font-size="13" font-weight="700" fill="#15803d">→ It’s Emma’s!</text>'
      ),
      storyOrContext: '放学后讲台旁留着一个红书包，回答是 “It’s Emma’s.”（它是艾玛的）。注意区分 Who’s（谁是）和 Whose（谁的）！',
      prompt: 'Fill in the question word: "— ______ red backpack is beside the desk? — It\'s Emma\'s."',
      options: ['Whose', 'Who', 'Which', 'Where'],
      answerIndex: 0,
      hint: '回答里带着所有格 ’s（Emma’s 艾玛的），说明问的是“谁的书包”！',
      explanation: 'Whose 意思是“谁的”，后面常紧跟名词（Whose red backpack...），专门用来提问物品的主人（回答用 It’s Emma’s / mine / hers）。',
      takeawayTitle: 'KET 满分锦囊',
      takeawayText: '🔑 KET 易混疑问词：Whose（谁的 → 答 Emma’s / mine） vs Who’s = Who is（是谁 → 答 She is my sister）。',
      speechText: "Whose red backpack is beside the desk? It's Emma's.",
      speechLang: 'en-GB',
    },
    {
      id: 'ket-tense-past',
      subject: 'english',
      category: 'KET 核心语法 · 一般过去时',
      title: 'Weekend Diary · 昨天的公园骑行',
      svg: svgWrap('Leo riding a bicycle in the park yesterday diary card', '#f2fbf7',
        '<rect x="20" y="20" width="124" height="100" rx="12" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>' +
        '<text x="82" y="46" text-anchor="middle" font-size="12" font-weight="800" fill="#166534">📅 YESTERDAY</text>' +
        '<circle cx="58" cy="92" r="14" fill="none" stroke="#15803d" stroke-width="3"/>' +
        '<circle cx="106" cy="92" r="14" fill="none" stroke="#15803d" stroke-width="3"/>' +
        '<polyline points="58,92 78,68 106,92" fill="none" stroke="#ea580c" stroke-width="3"/>' +
        '<rect x="160" y="30" width="140" height="80" rx="12" fill="#fff" stroke="#0d9488" stroke-width="2"/>' +
        '<text x="230" y="58" text-anchor="middle" font-size="13" font-weight="700" fill="#134e4a">ride → rode (过去式)</text>' +
        '<text x="230" y="84" text-anchor="middle" font-size="13" font-weight="700" fill="#134e4a">see → saw (过去式)</text>'
      ),
      storyOrContext: 'KET 完形和写作必考日记时态！只要看到时间路标词 “Yesterday”（昨天）或 “last Sunday”，动词就要穿上【过去式】外衣！',
      prompt: 'Complete Leo\'s diary: "Yesterday afternoon, Leo ______ his bike to the park and saw two squirrels."',
      options: ['rides', 'riding', 'rode', 'ride'],
      answerIndex: 2,
      hint: '开头有时间词 Yesterday（昨天），后半句已经用了过去式 saw，那 ride（骑车）的过去式是哪一个？',
      explanation: 'Yesterday 表示昨天发生的事，整句用一般过去时；ride 是不规则动词，它的过去式是 rode！',
      takeawayTitle: 'KET 满分锦囊',
      takeawayText: '🔑 KET 必背不规则过去式小口诀：\nride → rode（骑）、go → went（去）、see → saw（看见）、buy → bought（买）、eat → ate（吃）！',
      speechText: 'Yesterday afternoon, Leo rode his bike to the park and saw two squirrels.',
      speechLang: 'en-GB',
    },
    {
      id: 'ket-vocab-astronaut',
      subject: 'english',
      category: 'KET 主题词汇 · 职业猜谜',
      title: 'Space Riddle · 坐火箭飞向太空的人',
      svg: svgWrap('Astronaut in white spacesuit floating near rocket and stars', '#172554',
        '<rect x="6" y="6" width="308" height="128" rx="12" fill="#1e293b"/>' +
        '<circle cx="96" cy="56" r="20" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>' +
        '<rect x="84" y="48" width="24" height="14" rx="6" fill="#38bdf8"/>' +
        '<rect x="80" y="76" width="32" height="34" rx="8" fill="#f8fafc"/>' +
        '<polygon points="232,26 216,74 248,74" fill="#ef4444"/>' +
        '<rect x="220" y="54" width="24" height="38" rx="4" fill="#f1f5f9"/>' +
        '<polygon points="224,92 232,114 240,92" fill="#facc15"/>' +
        '<circle cx="44" cy="34" r="2.5" fill="#fde047"/><circle cx="164" cy="36" r="3" fill="#fde047"/><circle cx="282" cy="44" r="2.5" fill="#fde047"/>'
      ),
      storyOrContext: '来玩 KET 英文猜职业谜语（Job Riddle）："I wear a special white spacesuit and travel into space in a rocket!"',
      prompt: 'Read the riddle above. What is my job?',
      options: ['A dentist', 'An astronaut', 'A pilot on a bus', 'A chef'],
      answerIndex: 1,
      hint: 'spacesuit 是宇航服，travel into space in a rocket 是乘火箭飞入太空！注意元音开头要用 An 哦。',
      explanation: 'astronaut 是“宇航员”（以元音音素开头，前面用 an astronaut）；dentist 是牙医，chef 是主厨，pilot 是飞机飞行员。',
      takeawayTitle: 'KET 满分锦囊',
      takeawayText: '📚 KET 高频职业词汇：astronaut（宇航员）、pilot（飞行员）、engineer（工程师）、dentist（牙医）、journalist（记者）。',
      speechText: 'I wear a special white spacesuit and travel into space in a rocket. I am an astronaut!',
      speechLang: 'en-GB',
    },
    {
      id: 'ket-vocab-weather',
      subject: 'english',
      category: 'KET 主题词汇 · 天气与穿衣',
      title: 'Snowy Day · 下雪天出门戴什么？',
      svg: svgWrap('Snowy weather forecast minus 3 degrees and warm gloves', '#eff6ff',
        '<rect x="24" y="24" width="132" height="92" rx="12" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>' +
        '<text x="90" y="56" text-anchor="middle" font-size="22">❄️ ⛄</text>' +
        '<text x="90" y="84" text-anchor="middle" font-size="15" font-weight="800" fill="#1d4ed8">Snowy · -3°C</text>' +
        '<text x="90" y="104" text-anchor="middle" font-size="11.5" fill="#1e40af">Freezing cold!</text>' +
        '<rect x="174" y="24" width="122" height="92" rx="12" fill="#fff7ed" stroke="#f97316" stroke-width="2"/>' +
        '<text x="235" y="62" text-anchor="middle" font-size="28">🧤 🧣</text>' +
        '<text x="235" y="96" text-anchor="middle" font-size="13" font-weight="800" fill="#c2410c">Warm Winter Gear</text>'
      ),
      storyOrContext: '外面正在下大雪（snowing），气温零下 3 度（freezing cold 冰冷刺骨），妈妈提醒你出门保护好双手！',
      prompt: 'Choose the best word: "It\'s snowing and freezing outside! Don\'t forget to put on your warm coat and ______."',
      options: ['gloves', 'sunglasses', 'shorts', 'sandals'],
      answerIndex: 0,
      hint: 'sunglasses 是太阳镜，shorts 是短裤，sandals 是凉鞋；哪个词才是冬天保暖的手套？',
      explanation: 'gloves 是“手套”（scarf 是围巾，coat 是大衣），雪天穿戴它们才暖和；shorts（短裤）和 sandals（凉鞋）都是夏天穿的！',
      takeawayTitle: 'KET 满分锦囊',
      takeawayText: '📚 KET 天气与衣物搭配：\nfreezing / snowy（严寒下雪）→ coat, scarf, gloves, boots；\nsunny / hot（晴朗炎热）→ T-shirt, shorts, sunglasses, cap。\n短语：put on（穿上/戴上）！',
      speechText: "It's snowing and freezing outside! Don't forget to put on your warm coat and gloves.",
      speechLang: 'en-GB',
    },
    {
      id: 'ket-hobby-tennis',
      subject: 'english',
      category: 'KET 主题词汇 · 运动与器材',
      title: 'Sports Club · 用球拍隔网击球',
      svg: svgWrap('Tennis racket yellow ball and court net illustration', '#f4fce3',
        '<rect x="28" y="26" width="264" height="88" rx="10" fill="#bef264" stroke="#65a30d" stroke-width="2.5"/>' +
        '<line x1="160" y1="26" x2="160" y2="114" stroke="#fff" stroke-width="4" stroke-dasharray="6 3"/>' +
        '<ellipse cx="88" cy="62" rx="22" ry="26" fill="none" stroke="#1d4ed8" stroke-width="4"/>' +
        '<line x1="104" y1="82" x2="122" y2="102" stroke="#b45309" stroke-width="5" stroke-linecap="round"/>' +
        '<circle cx="212" cy="64" r="13" fill="#facc15" stroke="#ca8a04" stroke-width="2"/>' +
        '<text x="212" y="102" text-anchor="middle" font-size="12" font-weight="800" fill="#365314">racket + net + yellow ball</text>'
      ),
      storyOrContext: '学校运动俱乐部招新啦！读读这项运动的英文线索："You hit a small yellow ball over a net with a racket."',
      prompt: 'Which sport is the club describing?',
      options: ['Football', 'Swimming', 'Tennis', 'Skateboarding'],
      answerIndex: 2,
      hint: 'racket 是“球拍”，net 是“球网”，hit a small yellow ball 是击打一颗黄色小球！',
      explanation: '用球拍（racket）把黄色小球打过球网（over a net）的运动正是网球（Tennis）！足球（Football）是用脚踢黑白大球，不用球拍哦。',
      takeawayTitle: 'KET 满分锦囊',
      takeawayText: '🔑 KET 运动动词搭配口诀：\n球类比赛用 play（play tennis / football）；\n带 -ing 的户外运动用 go（go swimming / skateboarding）；\n体操武术用 do（do yoga / kung fu）！',
      speechText: 'You hit a small yellow ball over a net with a racket. The sport is tennis!',
      speechLang: 'en-GB',
    },
  ]);

  const KET_VOCAB_MAP = Object.freeze({
    'ket-sign-zoo': ['MONKEY', 'VISITOR'],
    'ket-sign-pool': ['SWIM', 'ADULT'],
    'ket-sign-library': ['LIBRARY', 'RETURN', 'BORROW'],
    'ket-sign-trip': ['MUSEUM', 'PICNIC'],
    'ket-chat-museum': ['MUSEUM', 'CASTLE'],
    'ket-chat-price': ['TICKET', 'MARKET'],
    'ket-chat-borrow': ['BORROW', 'PENCIL'],
    'ket-map-between': ['BRIDGE', 'MARKET'],
    'ket-time-quarter': ['CLOCK', 'WINTER'],
    'ket-comp-whale': ['ISLAND', 'FOREST'],
    'ket-qword-whose': ['JACKET', 'CAMERA'],
    'ket-tense-past': ['FOREST', 'PICNIC'],
    'ket-vocab-astronaut': ['ROCKET', 'PLANET'],
    'ket-vocab-weather': ['GLOVES', 'WINTER', 'JACKET'],
    'ket-hobby-tennis': ['TENNIS', 'RACKET'],
  });

  function canonicalId(id) {
    return typeof id === 'string' ? id.replace(/-dyn-\d+$/, '') : '';
  }

  function pickInt(min, max, rand) {
    const fn = typeof rand === 'function' ? rand : Math.random;
    return min + Math.floor(Math.max(0, Math.min(0.999999, fn())) * (max - min + 1));
  }

  function uniqueNumericOptions(answer, candidates, suffix = '') {
    const list = [answer];
    for (const c of candidates) {
      if (Number.isFinite(c) && c > 0 && !list.includes(c)) {
        list.push(c);
      }
      if (list.length === 4) break;
    }
    let delta = 1;
    while (list.length < 4) {
      const next = answer + delta;
      if (!list.includes(next)) list.push(next);
      delta += 1;
    }
    return list.map((n) => `${n}${suffix}`);
  }

  let dynSeq = 1;

  const DYNAMIC_MATH_GENERATORS = Object.freeze({
    'math-make100'(rand) {
      const a = [96, 97, 98, 99][pickInt(0, 3, rand)];
      const borrow = 100 - a;
      const b = pickInt(24, 76, rand);
      const rem = b - borrow;
      const ans = 100 + rem;
      const options = uniqueNumericOptions(ans, [ans - 10, ans + borrow, ans + 10]);
      return {
        id: `math-make100-dyn-${dynSeq++}`,
        baseId: 'math-make100',
        subject: 'math',
        category: '速算妙招 · 凑整百搬家法',
        title: `给 ${a} 借 ${borrow} 凑成整百 100`,
        svg: svgWrap(`${a}加${b}借${borrow}凑100示意图`, '#fff9ee',
          `<rect x="18" y="34" width="94" height="72" rx="12" fill="#ffe0b2" stroke="#f57c00" stroke-width="2"/>` +
          `<text x="65" y="66" text-anchor="middle" font-size="24" font-weight="800" fill="#bf360c">${a}</text>` +
          `<text x="65" y="92" text-anchor="middle" font-size="12" fill="#8d4900">还差 ${borrow} 到 100</text>` +
          `<path d="M188 38 C160 12, 128 12, 102 34" fill="none" stroke="#2e7d32" stroke-width="3" stroke-dasharray="5 3"/>` +
          `<polygon points="100,36 109,34 105,26" fill="#2e7d32"/>` +
          `<circle cx="146" cy="20" r="13" fill="#43a047"/><text x="146" y="25" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">+${borrow}</text>` +
          `<rect x="146" y="42" width="76" height="64" rx="12" fill="#dcedc8" stroke="#558b2f" stroke-width="2"/>` +
          `<text x="184" y="69" text-anchor="middle" font-size="20" font-weight="800" fill="#33691e">${b}</text>` +
          `<text x="184" y="92" text-anchor="middle" font-size="12" fill="#33691e">= ${borrow} + ${rem}</text>` +
          `<text x="236" y="79" text-anchor="middle" font-size="20" font-weight="800" fill="#6d4c41">→</text>` +
          `<rect x="250" y="36" width="56" height="70" rx="12" fill="#fff3e0" stroke="#ef6c00" stroke-width="2"/>` +
          `<text x="278" y="66" text-anchor="middle" font-size="15" font-weight="800" fill="#e65100">100</text>` +
          `<text x="278" y="90" text-anchor="middle" font-size="14" font-weight="700" fill="#2e7d32">+${rem}</text>`
        ),
        storyOrContext: `速算小达人遇到 ${a} + ${b} 时，先把接近整百的 ${a} 凑成 100！看看左边图：${a} 离 100 只差 ${borrow}。`,
        prompt: `用「借数凑整百」巧算，${a} + ${b} 等于多少？`,
        options,
        answerIndex: 0,
        hint: `把 ${b} 拆成 ${borrow} 和 ${rem}，把 ${borrow} 借给 ${a} 凑成 100，再算 100 + ${rem}！`,
        explanation: `${a} + ${b} = (${a} + ${borrow}) + (${b} - ${borrow}) = 100 + ${rem} = ${ans}。`,
        takeawayTitle: '速算口诀',
        takeawayText: `接近整百先找差（${a} 差 ${borrow}），从旁借来凑成百，整百加余最省力！`,
        speechText: `用借数凑整百巧算，${a}加${b}等于多少？`,
        speechLang: 'zh-CN',
      };
    },
    'math-25x4'(rand) {
      const k = pickInt(3, 9, rand);
      const n = 4 * k;
      const ans = k * 100;
      const options = uniqueNumericOptions(ans, [ans - 50, ans + 50, ans + 100]);
      const boxes = Math.min(k, 3);
      return {
        id: `math-25x4-dyn-${dynSeq++}`,
        baseId: 'math-25x4',
        subject: 'math',
        category: '速算妙招 · 黄金乘法朋友',
        title: `25 找 4 变百宝箱：25 × ${n}`,
        svg: svgWrap(`25乘${n}拆成4乘${k}凑100示意图`, '#fffdf2',
          `<rect x="18" y="28" width="116" height="84" rx="12" fill="#fff3cd" stroke="#f59e0b" stroke-width="2"/>` +
          `<text x="76" y="58" text-anchor="middle" font-size="22" font-weight="800" fill="#b45309">25 × ${n}</text>` +
          `<text x="76" y="82" text-anchor="middle" font-size="13" fill="#78350f">${n} 拆成 4 × ${k}</text>` +
          `<text x="76" y="101" text-anchor="middle" font-size="12" font-weight="700" fill="#d97706">25 × 4 = 100！</text>` +
          `<text x="150" y="75" text-anchor="middle" font-size="20" font-weight="800" fill="#92400e">→</text>` +
          Array.from({ length: boxes }, (_, i) => {
            const x = 168 + i * 44;
            return `<rect x="${x}" y="34" width="38" height="62" rx="9" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>` +
              `<text x="${x + 19}" y="58" text-anchor="middle" font-size="10.5" font-weight="700" fill="#166534">25×4</text>` +
              `<text x="${x + 19}" y="80" text-anchor="middle" font-size="14" font-weight="800" fill="#15803d">100</text>`;
          }).join('') +
          `<text x="234" y="116" text-anchor="middle" font-size="12.5" font-weight="800" fill="#15803d">一共 ${k} 个 100 宝箱！</text>`
        ),
        storyOrContext: `25 的黄金好朋友是 4（25 × 4 = 100）！遇到 25 × ${n}，先把 ${n} 拆成 4 × ${k}。`,
        prompt: `用「25 找 4 凑整百」巧算，25 × ${n} 等于多少？`,
        options,
        answerIndex: 0,
        hint: `把 ${n} 拆成 4 × ${k}，先算 25 × 4 = 100，再算 100 × ${k}！`,
        explanation: `25 × ${n} = (25 × 4) × ${k} = 100 × ${k} = ${ans}。`,
        takeawayTitle: '速算口诀',
        takeawayText: '看见 25 快找 4（25×4=100），看见 125 快找 8（125×8=1000），拆出好友秒变整百！',
        speechText: `用25找4凑整百巧算，25乘${n}等于多少？`,
        speechLang: 'zh-CN',
      };
    },
    'math-mul11'(rand) {
      const d1 = pickInt(2, 7, rand);
      const d2 = pickInt(1, 9 - d1, rand);
      const n = d1 * 10 + d2;
      const mid = d1 + d2;
      const ans = d1 * 100 + mid * 10 + d2;
      const options = uniqueNumericOptions(ans, [ans - 10, ans + 10, d1 * 100 + d2 * 10 + d2]);
      return {
        id: `math-mul11-dyn-${dynSeq++}`,
        baseId: 'math-mul11',
        subject: 'math',
        category: '速算妙招 · 乘 11 魔法口诀',
        title: `两位数乘 11：${n} × 11 秒算`,
        svg: svgWrap(`${n}乘11两边一拉中间相加图解`, '#f6f3ff',
          `<rect x="20" y="42" width="84" height="56" rx="10" fill="#ede9fe" stroke="#7c3aed" stroke-width="2"/>` +
          `<text x="62" y="77" text-anchor="middle" font-size="22" font-weight="800" fill="#5b21b6">${n} × 11</text>` +
          `<text x="122" y="76" text-anchor="middle" font-size="20" font-weight="800" fill="#6d28d9">→</text>` +
          `<rect x="142" y="34" width="44" height="72" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>` +
          `<text x="164" y="78" text-anchor="middle" font-size="26" font-weight="800" fill="#1d4ed8">${d1}</text>` +
          `<rect x="196" y="34" width="52" height="72" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>` +
          `<text x="222" y="64" text-anchor="middle" font-size="13" font-weight="700" fill="#b45309">${d1} + ${d2}</text>` +
          `<text x="222" y="92" text-anchor="middle" font-size="22" font-weight="800" fill="#d97706">?</text>` +
          `<rect x="258" y="34" width="44" height="72" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>` +
          `<text x="280" y="78" text-anchor="middle" font-size="26" font-weight="800" fill="#1d4ed8">${d2}</text>`
        ),
        storyOrContext: `两位数乘 11 魔法：把 ${n} 的十位 ${d1} 和个位 ${d2} 往两边拉开，把它们的和放进正中间！`,
        prompt: `用「两边一拉，中间相加」口诀，${n} × 11 等于多少？`,
        options,
        answerIndex: 0,
        hint: `百位是 ${d1}，个位是 ${d2}，十位填上 ${d1} + ${d2} 的和！`,
        explanation: `两边拉开 ${d1} 和 ${d2}，中间相加 ${d1} + ${d2} = ${mid}，拼起来就是 ${ans}！`,
        takeawayTitle: '速算口诀',
        takeawayText: '两位数乘 11：两边一拉，中间相加；中间满十，向前进一！',
        speechText: `用两边一拉中间相加口诀，${n}乘11等于多少？`,
        speechLang: 'zh-CN',
      };
    },
    'math-sub100'(rand) {
      const tens = pickInt(2, 8, rand);
      const ones = pickInt(1, 9, rand);
      const n = tens * 10 + ones;
      const ans = 100 - n;
      const options = uniqueNumericOptions(ans, [ans + 10, ans - 10, (10 - tens) * 10 + (10 - ones)]);
      return {
        id: `math-sub100-dyn-${dynSeq++}`,
        baseId: 'math-sub100',
        subject: 'math',
        category: '速算妙招 · 整百减法免退位',
        title: `100 找零钱：100 - ${n}`,
        svg: svgWrap(`100减${n}凑九凑十图解`, '#fff7f5',
          `<rect x="18" y="24" width="110" height="92" rx="12" fill="#ffe4e6" stroke="#e11d48" stroke-width="2"/>` +
          `<text x="73" y="56" text-anchor="middle" font-size="20" font-weight="800" fill="#be123c">100 - ${n}</text>` +
          `<text x="73" y="82" text-anchor="middle" font-size="12" fill="#881337">100 = 90 + 10</text>` +
          `<text x="73" y="102" text-anchor="middle" font-size="11.5" font-weight="700" fill="#9f1239">告别连续借位！</text>` +
          `<rect x="146" y="22" width="154" height="44" rx="10" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>` +
          `<text x="223" y="49" text-anchor="middle" font-size="15" font-weight="800" fill="#0369a1">十位凑 9：9 - ${tens} = ?</text>` +
          `<rect x="146" y="74" width="154" height="44" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>` +
          `<text x="223" y="101" text-anchor="middle" font-size="15" font-weight="800" fill="#15803d">个位凑 10：10 - ${ones} = ?</text>`
        ),
        storyOrContext: `拿 100 元买 ${n} 元的文具，不用列竖式连续借位：十位和 ${tens} 凑成 9，个位和 ${ones} 凑成 10！`,
        prompt: `用「前位凑九，末位凑十」速算法，100 - ${n} 等于多少？`,
        options,
        answerIndex: 0,
        hint: `十位算 9 - ${tens} = ${9 - tens}，个位算 10 - ${ones} = ${10 - ones}！`,
        explanation: `十位 9 - ${tens} = ${9 - tens}，个位 10 - ${ones} = ${10 - ones}，合起来是 ${ans}（验算：${n} + ${ans} = 100）。`,
        takeawayTitle: '速算口诀',
        takeawayText: '整百减两位数不用借位愁：十位去凑九，个位去凑十！',
        speechText: `用前位凑九末位凑十的方法，100减${n}等于多少？`,
        speechLang: 'zh-CN',
      };
    },
    'math-head-tail10'(rand) {
      const t = pickInt(2, 7, rand);
      const u = pickInt(2, 8, rand);
      const v = 10 - u;
      const a = t * 10 + u;
      const b = t * 10 + v;
      const front = t * (t + 1);
      const back = u * v;
      const ans = front * 100 + back;
      const options = uniqueNumericOptions(ans, [t * t * 100 + back, ans + 100, ans - 10]);
      const backStr = String(back).padStart(2, '0');
      return {
        id: `math-head-tail10-dyn-${dynSeq++}`,
        baseId: 'math-head-tail10',
        subject: 'math',
        category: '速算妙招 · 头同尾合十',
        title: `${a} × ${b}：头同尾合十秒算`,
        svg: svgWrap(`${a}乘${b}头同尾合十图解`, '#fff8f0',
          `<rect x="18" y="34" width="90" height="72" rx="12" fill="#ffedd5" stroke="#ea580c" stroke-width="2"/>` +
          `<text x="63" y="65" text-anchor="middle" font-size="21" font-weight="800" fill="#9a3412">${a} × ${b}</text>` +
          `<text x="63" y="87" text-anchor="middle" font-size="11" fill="#7c2d12">头都是${t}，尾${u}+${v}=10</text>` +
          `<rect x="122" y="24" width="90" height="92" rx="12" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>` +
          `<text x="167" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="#1e40af">头×(头+1)</text>` +
          `<text x="167" y="74" text-anchor="middle" font-size="18" font-weight="800" fill="#1d4ed8">${t} × ${t + 1} = ${front}</text>` +
          `<text x="167" y="98" text-anchor="middle" font-size="12" fill="#1e3a8a">写前面</text>` +
          `<rect x="220" y="24" width="84" height="92" rx="12" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>` +
          `<text x="262" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="#166534">尾×尾</text>` +
          `<text x="262" y="74" text-anchor="middle" font-size="18" font-weight="800" fill="#15803d">${u} × ${v} = ${backStr}</text>` +
          `<text x="262" y="98" text-anchor="middle" font-size="12" fill="#14532d">写后面</text>`
        ),
        storyOrContext: `观察 ${a} × ${b}：十位都是 ${t}（头同），个位 ${u} + ${v} = 10（尾合十）！`,
        prompt: `用「头同尾合十」巧乘口诀，${a} × ${b} 等于多少？`,
        options,
        answerIndex: 0,
        hint: `前半部分算 ${t} × (${t} + 1) = ${front}，后半部分算 ${u} × ${v} = ${backStr}，拼起来！`,
        explanation: `${t} × ${t + 1} = ${front} 放前面，${u} × ${v} = ${backStr} 放后面，合起来就是 ${ans}！`,
        takeawayTitle: '速算口诀',
        takeawayText: '头同尾合十巧乘：头乘（头加一）写前面，尾乘尾（占两位，不足补 0）写后面！',
        speechText: `用头同尾合十巧乘，${a}乘${b}等于多少？`,
        speechLang: 'zh-CN',
      };
    },
    'math-trees'(rand) {
      const step = [4, 5, 6][pickInt(0, 2, rand)];
      const intervals = pickInt(3, 6, rand);
      const totalLen = step * intervals;
      const ans = intervals + 1;
      const options = uniqueNumericOptions(ans, [intervals, intervals + 2, Math.max(1, intervals - 1)], ' 棵');
      const dx = 240 / intervals;
      return {
        id: `math-trees-dyn-${dynSeq++}`,
        baseId: 'math-trees',
        subject: 'math',
        category: '奥数经典 · 植树间隔问题',
        title: `${totalLen} 米小路种树：两端都种几棵？`,
        svg: svgWrap(`${totalLen}米小路每隔${step}米种一棵树两端都种示意图`, '#f1faee',
          `<line x1="40" y1="98" x2="280" y2="98" stroke="#8d6e63" stroke-width="6" stroke-linecap="round"/>` +
          Array.from({ length: intervals }, (_, i) => {
            const x1 = 40 + i * dx;
            const x2 = x1 + dx;
            return `<text x="${(x1 + x2) / 2}" y="122" text-anchor="middle" font-size="11" font-weight="700" fill="#0369a1">${step}米</text>`;
          }).join('') +
          Array.from({ length: ans }, (_, i) => {
            const x = 40 + i * dx;
            return `<rect x="${x - 3.5}" y="72" width="7" height="26" fill="#795548"/><circle cx="${x}" cy="58" r="14" fill="#43a047"/>`;
          }).join('') +
          `<text x="160" y="24" text-anchor="middle" font-size="13" font-weight="700" fill="#1b5e20">总长 ${totalLen} 米 · 每隔 ${step} 米 · 两端都种</text>`
        ),
        storyOrContext: `在长 ${totalLen} 米的小路一侧每隔 ${step} 米种 1 棵小树，起点和终点（两端）都要种！`,
        prompt: `先算间隔数再数树：${totalLen} 米小路两端都种，一共要种几棵树？`,
        options,
        answerIndex: 0,
        hint: `${totalLen} ÷ ${step} = ${intervals} 是间隔数，别忘了起点多出的第 1 棵树！`,
        explanation: `间隔数 = ${totalLen} ÷ ${step} = ${intervals}（个），两端都种树：棵数 = 间隔数 + 1 = ${intervals} + 1 = ${ans}（棵）！`,
        takeawayTitle: '奥数锦囊',
        takeawayText: '植树问题看手指：5 根手指 4 个缝；两端都种树，棵数 = 间隔数 + 1！',
        speechText: `${totalLen}米小路每隔${step}米种一棵树，两端都种，一共要种几棵树？`,
        speechLang: 'zh-CN',
      };
    },
    'math-chicken-rabbit'(rand) {
      const heads = pickInt(5, 8, rand);
      const rabbits = pickInt(1, heads - 2, rand);
      const legs = 2 * heads + 2 * rabbits;
      const lifted = 2 * heads;
      const remLegs = legs - lifted;
      const options = uniqueNumericOptions(rabbits, [heads - rabbits, rabbits + 1, Math.max(1, rabbits - 1)], ' 只');
      return {
        id: `math-chicken-rabbit-dyn-${dynSeq++}`,
        baseId: 'math-chicken-rabbit',
        subject: 'math',
        category: '奥数经典 · 鸡兔同笼抬腿法',
        title: `吹哨抬两腿：${heads} 只动物 ${legs} 条腿`,
        svg: svgWrap(`鸡兔同笼${heads}只动物${legs}条腿抬腿法示意图`, '#fffaf0',
          `<rect x="20" y="20" width="280" height="32" rx="10" fill="#ffedd5" stroke="#ea580c" stroke-width="1.5"/>` +
          `<text x="160" y="41" text-anchor="middle" font-size="13" font-weight="800" fill="#9a3412">共 ${heads} 只鸡兔 · 一共 ${legs} 条腿</text>` +
          `<rect x="24" y="64" width="128" height="58" rx="10" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>` +
          `<text x="88" y="88" text-anchor="middle" font-size="12.5" font-weight="800" fill="#713f12">📣 吹哨各抬 2 条腿</text>` +
          `<text x="88" y="109" text-anchor="middle" font-size="12" fill="#854d0e">抬起 ${heads}×2 = ${lifted} 条腿</text>` +
          `<rect x="168" y="64" width="128" height="58" rx="10" fill="#fce7f3" stroke="#db2777" stroke-width="2"/>` +
          `<text x="232" y="88" text-anchor="middle" font-size="12.5" font-weight="800" fill="#831843">🐇 地上还剩 ${remLegs} 条腿</text>` +
          `<text x="232" y="109" text-anchor="middle" font-size="12" fill="#9d174d">每只小兔剩 2 条腿！</text>`
        ),
        storyOrContext: `草地上鸡和兔一共有 ${heads} 只，数一数共 ${legs} 条腿。吹哨让每只动物都抬起 2 条腿，一共抬起了 ${lifted} 条腿！`,
        prompt: `地上还剩 ${remLegs} 条腿全是小兔的（每只兔剩 2 条），请问有几只小兔？`,
        options,
        answerIndex: 0,
        hint: `总腿数 ${legs} 减去抬起的 ${lifted} 条腿还剩 ${remLegs} 条，每只小兔占 2 条，${remLegs} ÷ 2 = ?`,
        explanation: `抬起 ${heads} × 2 = ${lifted} 条腿，地上剩 ${legs} - ${lifted} = ${remLegs} 条腿，每只兔剩 2 条，所以兔子有 ${remLegs} ÷ 2 = ${rabbits} 只！`,
        takeawayTitle: '奥数锦囊',
        takeawayText: '鸡兔同笼不用慌，一声哨响抬两腿；总腿减去双倍头，剩腿除二就是兔！',
        speechText: `鸡和兔共${heads}只，共${legs}条腿，用抬腿法算一算有几只小兔？`,
        speechLang: 'zh-CN',
      };
    },
    'math-queue-overlap'(rand) {
      const leftRank = pickInt(3, 8, rand);
      const rightRank = pickInt(4, 9, rand);
      const ans = leftRank + rightRank - 1;
      const options = uniqueNumericOptions(ans, [leftRank + rightRank, ans - 1, ans + 2], ' 人');
      return {
        id: `math-queue-overlap-dyn-${dynSeq++}`,
        baseId: 'math-queue-overlap',
        subject: 'math',
        category: '奥数经典 · 排队重叠问题',
        title: `排队报数：左第 ${leftRank}、右第 ${rightRank}`,
        svg: svgWrap(`排队从左数第${leftRank}从右数第${rightRank}示意图`, '#f4f8ff',
          `<rect x="24" y="24" width="136" height="32" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>` +
          `<text x="92" y="45" text-anchor="middle" font-size="13" font-weight="800" fill="#1d4ed8">从左数排第 ${leftRank} →</text>` +
          `<rect x="160" y="88" width="136" height="32" rx="10" fill="#ffe4e6" stroke="#e11d48" stroke-width="2"/>` +
          `<text x="228" y="109" text-anchor="middle" font-size="13" font-weight="800" fill="#be123c">← 从右数排第 ${rightRank}</text>` +
          `<circle cx="160" cy="68" r="18" fill="#fbbf24" stroke="#d97706" stroke-width="2.5"/>` +
          `<text x="160" y="73" text-anchor="middle" font-size="13" font-weight="800" fill="#78350f">★小明</text>` +
          `<text x="244" y="45" text-anchor="middle" font-size="11.5" font-weight="700" fill="#92400e">小明被数了 2 次！</text>`
        ),
        storyOrContext: `做早操站成一排，小明发现从左边数自己排在第 ${leftRank} 个，从右边数自己排在第 ${rightRank} 个。`,
        prompt: `别把主角数两遍！小明这一排一共有多少个小朋友？`,
        options,
        answerIndex: 0,
        hint: `${leftRank} + ${rightRank} 把中间的小明左右各算了 1 次，记得减掉重复的 1！`,
        explanation: `${leftRank} + ${rightRank} - 1 = ${ans}（人）。小明被重复数了 1 次，所以减 1！`,
        takeawayTitle: '奥数锦囊',
        takeawayText: '排队问题画圆圈：左右都数到自己，两数相加再减 1！',
        speechText: `小明从左数排第${leftRank}，从右数排第${rightRank}，这一排一共有多少人？`,
        speechLang: 'zh-CN',
      };
    },
  });

  function generateDynamicMathQuestion(baseId, rand = Math.random) {
    const gen = DYNAMIC_MATH_GENERATORS[canonicalId(baseId)];
    return gen ? gen(rand) : null;
  }

  function shuffleQuestion(q, rand = Math.random) {
    if (!q || !Array.isArray(q.options) || q.options.length <= 1) return q;
    const fn = typeof rand === 'function' ? rand : Math.random;
    const indexed = q.options.map((text, idx) => ({ text, isAnswer: idx === q.answerIndex }));
    for (let i = indexed.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.max(0, Math.min(0.999999, fn())) * (i + 1));
      const tmp = indexed[i];
      indexed[i] = indexed[j];
      indexed[j] = tmp;
    }
    const newAnswerIndex = indexed.findIndex((item) => item.isAnswer);
    return {
      ...q,
      baseId: q.baseId || canonicalId(q.id),
      options: indexed.map((item) => item.text),
      answerIndex: newAnswerIndex,
    };
  }

  function getQuestionsBySubject(subject) {
    if (!subject || !VALID_SUBJECTS.includes(subject)) {
      return QUESTIONS.slice();
    }
    return QUESTIONS.filter((q) => q.subject === subject);
  }

  function getQuestionById(id) {
    if (typeof id !== 'string') return null;
    const base = canonicalId(id);
    return QUESTIONS.find((q) => q.id === id || q.id === base) || null;
  }

  function getMistakeKetWords(mistakeIds) {
    if (!Array.isArray(mistakeIds)) return [];
    const out = [];
    for (const rawId of mistakeIds) {
      const words = KET_VOCAB_MAP[canonicalId(rawId)];
      if (Array.isArray(words)) {
        for (const w of words) {
          if (!out.includes(w)) out.push(w);
        }
      }
    }
    return out;
  }

  function recommendSubject(quizSubjects) {
    const counts = quizSubjects && typeof quizSubjects === 'object' ? quizSubjects : {};
    let best = 'math';
    let minVal = Number.isFinite(Number(counts.math)) ? Number(counts.math) : 0;
    for (const sub of ['chinese', 'english']) {
      const v = Number.isFinite(Number(counts[sub])) ? Number(counts[sub]) : 0;
      if (v < minVal) {
        minVal = v;
        best = sub;
      }
    }
    return best;
  }

  function pickQuestion(options = {}) {
    const subject = VALID_SUBJECTS.includes(options.subject) ? options.subject : 'math';
    const seenSet = new Set(Array.isArray(options.seenIds) ? options.seenIds.map(canonicalId) : []);
    const mistakeSet = new Set(Array.isArray(options.mistakeIds) ? options.mistakeIds.map(canonicalId) : []);
    const excludeBase = typeof options.excludeId === 'string' ? canonicalId(options.excludeId) : null;
    const rand = typeof options.rand === 'function' ? options.rand : Math.random;
    const shouldShuffle = options.shuffle !== false;
    const useDynamic = Boolean(options.dynamic);

    const pool = getQuestionsBySubject(subject);
    let isReview = false;
    let candidates = pool.filter((q) => mistakeSet.has(q.id) && q.id !== excludeBase);
    if (candidates.length) {
      isReview = true;
    } else {
      candidates = pool.filter((q) => !seenSet.has(q.id) && q.id !== excludeBase);
      if (!candidates.length) {
        candidates = pool.filter((q) => !seenSet.has(q.id));
      }
      if (!candidates.length) {
        candidates = pool.filter((q) => q.id !== excludeBase);
      }
      if (!candidates.length) {
        candidates = pool;
      }
    }

    const idx = Math.max(0, Math.min(candidates.length - 1, Math.floor(Math.max(0, Math.min(0.999999, rand())) * candidates.length)));
    let chosen = candidates[idx];
    if (useDynamic && subject === 'math' && DYNAMIC_MATH_GENERATORS[chosen.id]) {
      chosen = generateDynamicMathQuestion(chosen.id, rand) || chosen;
    }
    const baseCopy = { ...chosen, baseId: chosen.baseId || canonicalId(chosen.id), isReview };
    return shouldShuffle ? shuffleQuestion(baseCopy, rand) : baseCopy;
  }

  function checkAnswer(questionOrId, optionIndex) {
    const q = questionOrId && typeof questionOrId === 'object' && Array.isArray(questionOrId.options)
      ? questionOrId
      : getQuestionById(questionOrId);
    if (!q) {
      return { valid: false, correct: false, answerIndex: -1, hint: '', explanation: '', takeawayTitle: '', takeawayText: '' };
    }
    const idx = Number(optionIndex);
    const correct = Number.isInteger(idx) && idx === q.answerIndex;
    return {
      valid: true,
      correct,
      answerIndex: q.answerIndex,
      hint: q.hint,
      explanation: q.explanation,
      takeawayTitle: q.takeawayTitle,
      takeawayText: q.takeawayText,
    };
  }

  return {
    SUBJECTS,
    VALID_SUBJECTS,
    QUESTIONS,
    KET_VOCAB_MAP,
    DYNAMIC_MATH_GENERATORS,
    getQuestionsBySubject,
    getQuestionById,
    getMistakeKetWords,
    generateDynamicMathQuestion,
    shuffleQuestion,
    recommendSubject,
    pickQuestion,
    checkAnswer,
  };
});
