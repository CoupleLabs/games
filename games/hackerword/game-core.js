(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.HackerwordCore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  const BANK = {
    3: [
      { word: "cat", zh: "猫", emoji: "🐱" },
      { word: "dog", zh: "狗", emoji: "🐶" },
      { word: "pig", zh: "猪", emoji: "🐷" },
      { word: "cow", zh: "奶牛", emoji: "🐮" },
      { word: "sun", zh: "太阳", emoji: "☀️" },
      { word: "bus", zh: "公交车", emoji: "🚌" },
      { word: "car", zh: "汽车", emoji: "🚗" },
      { word: "egg", zh: "鸡蛋", emoji: "🥚" },
      { word: "red", zh: "红色", emoji: "🔴" },
      { word: "hat", zh: "帽子", emoji: "👒" },
      { word: "bag", zh: "书包", emoji: "🎒" },
      { word: "box", zh: "盒子", emoji: "📦" },
      { word: "cup", zh: "杯子", emoji: "🥤" },
      { word: "bed", zh: "床", emoji: "🛏️" },
      { word: "pen", zh: "钢笔", emoji: "🖊️" },
      { word: "map", zh: "地图", emoji: "🗺️" },
      { word: "fox", zh: "狐狸", emoji: "🦊" },
      { word: "ant", zh: "蚂蚁", emoji: "🐜" },
      { word: "bee", zh: "蜜蜂", emoji: "🐝" },
      { word: "owl", zh: "猫头鹰", emoji: "🦉" },
      { word: "ice", zh: "冰", emoji: "🧊" },
      { word: "toy", zh: "玩具", emoji: "🧸" },
      { word: "six", zh: "六", emoji: "6️⃣" },
      { word: "ten", zh: "十", emoji: "🔟" },
    ],
    4: [
      { word: "fish", zh: "鱼", emoji: "🐟" },
      { word: "bird", zh: "鸟", emoji: "🐦" },
      { word: "bear", zh: "熊", emoji: "🐻" },
      { word: "lion", zh: "狮子", emoji: "🦁" },
      { word: "duck", zh: "鸭子", emoji: "🦆" },
      { word: "frog", zh: "青蛙", emoji: "🐸" },
      { word: "book", zh: "书", emoji: "📖" },
      { word: "cake", zh: "蛋糕", emoji: "🎂" },
      { word: "milk", zh: "牛奶", emoji: "🥛" },
      { word: "rice", zh: "米饭", emoji: "🍚" },
      { word: "tree", zh: "树", emoji: "🌳" },
      { word: "star", zh: "星星", emoji: "⭐" },
      { word: "moon", zh: "月亮", emoji: "🌙" },
      { word: "rain", zh: "雨", emoji: "🌧️" },
      { word: "snow", zh: "雪", emoji: "❄️" },
      { word: "kite", zh: "风筝", emoji: "🪁" },
      { word: "ball", zh: "球", emoji: "⚽" },
      { word: "doll", zh: "娃娃", emoji: "🪆" },
      { word: "ship", zh: "轮船", emoji: "🚢" },
      { word: "bike", zh: "自行车", emoji: "🚲" },
      { word: "blue", zh: "蓝色", emoji: "🔵" },
      { word: "pink", zh: "粉色", emoji: "🎀" },
      { word: "hand", zh: "手", emoji: "✋" },
      { word: "nose", zh: "鼻子", emoji: "👃" },
    ],
    5: [
      { word: "apple", zh: "苹果", emoji: "🍎" },
      { word: "grape", zh: "葡萄", emoji: "🍇" },
      { word: "peach", zh: "桃子", emoji: "🍑" },
      { word: "lemon", zh: "柠檬", emoji: "🍋" },
      { word: "bread", zh: "面包", emoji: "🍞" },
      { word: "candy", zh: "糖果", emoji: "🍬" },
      { word: "juice", zh: "果汁", emoji: "🧃" },
      { word: "water", zh: "水", emoji: "💧" },
      { word: "panda", zh: "熊猫", emoji: "🐼" },
      { word: "tiger", zh: "老虎", emoji: "🐯" },
      { word: "zebra", zh: "斑马", emoji: "🦓" },
      { word: "horse", zh: "马", emoji: "🐴" },
      { word: "sheep", zh: "绵羊", emoji: "🐑" },
      { word: "mouse", zh: "老鼠", emoji: "🐭" },
      { word: "snake", zh: "蛇", emoji: "🐍" },
      { word: "train", zh: "火车", emoji: "🚆" },
      { word: "plane", zh: "飞机", emoji: "✈️" },
      { word: "robot", zh: "机器人", emoji: "🤖" },
      { word: "house", zh: "房子", emoji: "🏠" },
      { word: "chair", zh: "椅子", emoji: "🪑" },
      { word: "clock", zh: "时钟", emoji: "⏰" },
      { word: "green", zh: "绿色", emoji: "🟢" },
      { word: "white", zh: "白色", emoji: "⚪" },
      { word: "happy", zh: "开心", emoji: "😄" },
    ],
    ket: [
      { word: "museum", zh: "博物馆", emoji: "🏛️" },
      { word: "ticket", zh: "票", emoji: "🎫" },
      { word: "gloves", zh: "手套", emoji: "🧤" },
      { word: "tennis", zh: "网球", emoji: "🎾" },
      { word: "racket", zh: "球拍", emoji: "🏸" },
      { word: "rocket", zh: "火箭", emoji: "🚀" },
      { word: "island", zh: "岛屿", emoji: "🏝️" },
      { word: "bridge", zh: "桥", emoji: "🌉" },
      { word: "market", zh: "市场", emoji: "🛍️" },
      { word: "picnic", zh: "野餐", emoji: "🧺" },
      { word: "camera", zh: "照相机", emoji: "📷" },
      { word: "castle", zh: "城堡", emoji: "🏰" },
      { word: "guitar", zh: "吉他", emoji: "🎸" },
      { word: "doctor", zh: "医生", emoji: "🩺" },
      { word: "winter", zh: "冬天", emoji: "⛄" },
      { word: "jacket", zh: "夹克", emoji: "🧥" },
      { word: "forest", zh: "森林", emoji: "🌲" },
      { word: "borrow", zh: "借入", emoji: "📖" },
      { word: "return", zh: "归还", emoji: "↩️" },
      { word: "planet", zh: "行星", emoji: "🪐" },
    ],
  };

  const KET_BANK = BANK.ket;
  const LEVELS = [3, 4, 5];
  const WORDS = BANK[5].map((e) => e.word);
  const MAX_ATTEMPTS = 6;
  const PRIORITY = { miss: 1, trace: 2, hit: 3 };

  const ENTRY_BY_WORD = new Map();
  for (const lv of [...LEVELS, "ket"]) {
    for (const entry of BANK[lv]) {
      ENTRY_BY_WORD.set(entry.word, entry);
    }
  }

  function pickEntry(randomFn = Math.random, level = 5) {
    const lv = level === "ket" ? "ket" : LEVELS.includes(level) ? level : 5;
    const list = BANK[lv];
    const fn = typeof randomFn === "function" ? randomFn : Math.random;
    const index = Math.floor(fn() * list.length);
    return list[Math.max(0, Math.min(list.length - 1, index))];
  }

  function pickWord(randomFn = Math.random) {
    return pickEntry(randomFn, 5).word;
  }

  function createGame(options = {}) {
    let entry;
    if (options.secret) {
      const secret = String(options.secret).toLowerCase();
      entry = ENTRY_BY_WORD.get(secret) || { word: secret, zh: "", emoji: "" };
    } else {
      const lv =
        options.level === "ket" ? "ket" : LEVELS.includes(options.level) ? options.level : 5;
      entry = pickEntry(options.randomFn, lv);
    }

    return {
      secret: entry.word,
      length: entry.word.length,
      entry,
      guesses: [],
      maxAttempts: MAX_ATTEMPTS,
      status: "playing",
    };
  }

  function scoreGuess(secret, guess) {
    const result = Array(secret.length).fill("miss");
    const counts = new Map();

    for (let i = 0; i < secret.length; i += 1) {
      if (guess[i] === secret[i]) {
        result[i] = "hit";
      } else {
        counts.set(secret[i], (counts.get(secret[i]) || 0) + 1);
      }
    }

    for (let i = 0; i < guess.length; i += 1) {
      if (result[i] === "hit") {
        continue;
      }
      const count = counts.get(guess[i]) || 0;
      if (count > 0) {
        result[i] = "trace";
        counts.set(guess[i], count - 1);
      }
    }

    return result;
  }

  function isValidGuess(game, guess) {
    return typeof guess === "string" && /^[a-z]+$/i.test(guess) && guess.length === game.length;
  }

  function submitGuess(game, guess) {
    const normalized = String(guess || "").toLowerCase();
    if (game.status !== "playing" || !isValidGuess(game, normalized)) {
      return game;
    }

    const score = scoreGuess(game.secret, normalized);
    const guesses = [...game.guesses, { word: normalized, score }];
    let status = "playing";

    if (normalized === game.secret) {
      status = "won";
    } else if (guesses.length >= game.maxAttempts) {
      status = "lost";
    }

    return {
      ...game,
      guesses,
      status,
    };
  }

  function keyStates(game) {
    const states = {};
    for (const entry of game.guesses || []) {
      for (let i = 0; i < entry.word.length; i += 1) {
        const ch = entry.word[i];
        const next = entry.score[i];
        const prev = states[ch];
        if (!prev || PRIORITY[next] > PRIORITY[prev]) {
          states[ch] = next;
        }
      }
    }
    return states;
  }

  return {
    BANK,
    KET_BANK,
    LEVELS,
    WORDS,
    MAX_ATTEMPTS,
    createGame,
    pickEntry,
    pickWord,
    scoreGuess,
    submitGuess,
    keyStates,
  };
});
