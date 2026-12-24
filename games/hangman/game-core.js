(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.HangmanCore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  const CATEGORIES = {
    animals: "动物",
    food: "食物",
    colors: "颜色",
    body: "身体",
    school: "学校",
    nature: "自然",
    transport: "交通",
    play: "玩耍",
    ket: "KET高频",
  };

  const BANK = [
    // animals (16)
    { word: "CAT", zh: "猫", emoji: "🐱", category: "animals" },
    { word: "DOG", zh: "狗", emoji: "🐶", category: "animals" },
    { word: "PIG", zh: "猪", emoji: "🐷", category: "animals" },
    { word: "COW", zh: "奶牛", emoji: "🐮", category: "animals" },
    { word: "DUCK", zh: "鸭子", emoji: "🦆", category: "animals" },
    { word: "FISH", zh: "鱼", emoji: "🐟", category: "animals" },
    { word: "BIRD", zh: "鸟", emoji: "🐦", category: "animals" },
    { word: "BEAR", zh: "熊", emoji: "🐻", category: "animals" },
    { word: "LION", zh: "狮子", emoji: "🦁", category: "animals" },
    { word: "TIGER", zh: "老虎", emoji: "🐯", category: "animals" },
    { word: "MONKEY", zh: "猴子", emoji: "🐵", category: "animals" },
    { word: "PANDA", zh: "熊猫", emoji: "🐼", category: "animals" },
    { word: "RABBIT", zh: "兔子", emoji: "🐰", category: "animals" },
    { word: "HORSE", zh: "马", emoji: "🐴", category: "animals" },
    { word: "SHEEP", zh: "绵羊", emoji: "🐑", category: "animals" },
    { word: "ZEBRA", zh: "斑马", emoji: "🦓", category: "animals" },
    // food (16)
    { word: "APPLE", zh: "苹果", emoji: "🍎", category: "food" },
    { word: "BANANA", zh: "香蕉", emoji: "🍌", category: "food" },
    { word: "ORANGE", zh: "橙子", emoji: "🍊", category: "food" },
    { word: "PEAR", zh: "梨", emoji: "🍐", category: "food" },
    { word: "GRAPE", zh: "葡萄", emoji: "🍇", category: "food" },
    { word: "PEACH", zh: "桃子", emoji: "🍑", category: "food" },
    { word: "EGG", zh: "鸡蛋", emoji: "🥚", category: "food" },
    { word: "MILK", zh: "牛奶", emoji: "🥛", category: "food" },
    { word: "BREAD", zh: "面包", emoji: "🍞", category: "food" },
    { word: "RICE", zh: "米饭", emoji: "🍚", category: "food" },
    { word: "CAKE", zh: "蛋糕", emoji: "🎂", category: "food" },
    { word: "JUICE", zh: "果汁", emoji: "🧃", category: "food" },
    { word: "WATER", zh: "水", emoji: "💧", category: "food" },
    { word: "CANDY", zh: "糖果", emoji: "🍬", category: "food" },
    { word: "NOODLES", zh: "面条", emoji: "🍜", category: "food" },
    { word: "CARROT", zh: "胡萝卜", emoji: "🥕", category: "food" },
    // colors (9)
    { word: "RED", zh: "红色", emoji: "🔴", category: "colors" },
    { word: "BLUE", zh: "蓝色", emoji: "🔵", category: "colors" },
    { word: "GREEN", zh: "绿色", emoji: "🟢", category: "colors" },
    { word: "YELLOW", zh: "黄色", emoji: "🟡", category: "colors" },
    { word: "BLACK", zh: "黑色", emoji: "⚫", category: "colors" },
    { word: "WHITE", zh: "白色", emoji: "⚪", category: "colors" },
    { word: "PINK", zh: "粉色", emoji: "🎀", category: "colors" },
    { word: "BROWN", zh: "棕色", emoji: "🟤", category: "colors" },
    { word: "PURPLE", zh: "紫色", emoji: "🟣", category: "colors" },
    // body (10)
    { word: "EYE", zh: "眼睛", emoji: "👁️", category: "body" },
    { word: "EAR", zh: "耳朵", emoji: "👂", category: "body" },
    { word: "NOSE", zh: "鼻子", emoji: "👃", category: "body" },
    { word: "MOUTH", zh: "嘴巴", emoji: "👄", category: "body" },
    { word: "HAND", zh: "手", emoji: "✋", category: "body" },
    { word: "FOOT", zh: "脚", emoji: "🦶", category: "body" },
    { word: "HEAD", zh: "头", emoji: "🙂", category: "body" },
    { word: "ARM", zh: "胳膊", emoji: "💪", category: "body" },
    { word: "LEG", zh: "腿", emoji: "🦵", category: "body" },
    { word: "FACE", zh: "脸", emoji: "😊", category: "body" },
    // school (12)
    { word: "BOOK", zh: "书", emoji: "📖", category: "school" },
    { word: "PEN", zh: "钢笔", emoji: "🖊️", category: "school" },
    { word: "PENCIL", zh: "铅笔", emoji: "✏️", category: "school" },
    { word: "RULER", zh: "尺子", emoji: "📏", category: "school" },
    { word: "BAG", zh: "书包", emoji: "🎒", category: "school" },
    { word: "CHAIR", zh: "椅子", emoji: "🪑", category: "school" },
    { word: "TEACHER", zh: "老师", emoji: "🧑‍🏫", category: "school" },
    { word: "SCHOOL", zh: "学校", emoji: "🏫", category: "school" },
    { word: "CLASS", zh: "班级", emoji: "👫", category: "school" },
    { word: "ERASER", zh: "橡皮", emoji: "🧽", category: "school" },
    { word: "CRAYON", zh: "蜡笔", emoji: "🖍️", category: "school" },
    { word: "MAP", zh: "地图", emoji: "🗺️", category: "school" },
    // nature (12)
    { word: "SUN", zh: "太阳", emoji: "☀️", category: "nature" },
    { word: "MOON", zh: "月亮", emoji: "🌙", category: "nature" },
    { word: "STAR", zh: "星星", emoji: "⭐", category: "nature" },
    { word: "TREE", zh: "树", emoji: "🌳", category: "nature" },
    { word: "FLOWER", zh: "花", emoji: "🌸", category: "nature" },
    { word: "RAIN", zh: "雨", emoji: "🌧️", category: "nature" },
    { word: "SNOW", zh: "雪", emoji: "❄️", category: "nature" },
    { word: "WIND", zh: "风", emoji: "🌬️", category: "nature" },
    { word: "CLOUD", zh: "云", emoji: "☁️", category: "nature" },
    { word: "RIVER", zh: "河", emoji: "🏞️", category: "nature" },
    { word: "SKY", zh: "天空", emoji: "🌌", category: "nature" },
    { word: "SEA", zh: "大海", emoji: "🌊", category: "nature" },
    // transport (8)
    { word: "BUS", zh: "公交车", emoji: "🚌", category: "transport" },
    { word: "CAR", zh: "小汽车", emoji: "🚗", category: "transport" },
    { word: "BIKE", zh: "自行车", emoji: "🚲", category: "transport" },
    { word: "BOAT", zh: "小船", emoji: "⛵", category: "transport" },
    { word: "SHIP", zh: "轮船", emoji: "🚢", category: "transport" },
    { word: "TRAIN", zh: "火车", emoji: "🚆", category: "transport" },
    { word: "PLANE", zh: "飞机", emoji: "✈️", category: "transport" },
    { word: "TAXI", zh: "出租车", emoji: "🚕", category: "transport" },
    // play (8)
    { word: "BALL", zh: "球", emoji: "⚽", category: "play" },
    { word: "KITE", zh: "风筝", emoji: "🪁", category: "play" },
    { word: "DOLL", zh: "娃娃", emoji: "🪆", category: "play" },
    { word: "ROBOT", zh: "机器人", emoji: "🤖", category: "play" },
    { word: "GAME", zh: "游戏", emoji: "🎮", category: "play" },
    { word: "SWIM", zh: "游泳", emoji: "🏊", category: "play" },
    { word: "RUN", zh: "跑步", emoji: "🏃", category: "play" },
    { word: "JUMP", zh: "跳", emoji: "🤸", category: "play" },
    // ket (20)
    { word: "MUSEUM", zh: "博物馆", emoji: "🏛️", category: "ket" },
    { word: "LIBRARY", zh: "图书馆", emoji: "📚", category: "ket" },
    { word: "TICKET", zh: "票", emoji: "🎫", category: "ket" },
    { word: "GLOVES", zh: "手套", emoji: "🧤", category: "ket" },
    { word: "TENNIS", zh: "网球", emoji: "🎾", category: "ket" },
    { word: "RACKET", zh: "球拍", emoji: "🏸", category: "ket" },
    { word: "ROCKET", zh: "火箭", emoji: "🚀", category: "ket" },
    { word: "ISLAND", zh: "岛屿", emoji: "🏝️", category: "ket" },
    { word: "BRIDGE", zh: "桥", emoji: "🌉", category: "ket" },
    { word: "MARKET", zh: "市场", emoji: "🛍️", category: "ket" },
    { word: "PICNIC", zh: "野餐", emoji: "🧺", category: "ket" },
    { word: "CAMERA", zh: "照相机", emoji: "📷", category: "ket" },
    { word: "CASTLE", zh: "城堡", emoji: "🏰", category: "ket" },
    { word: "GUITAR", zh: "吉他", emoji: "🎸", category: "ket" },
    { word: "DOCTOR", zh: "医生", emoji: "🩺", category: "ket" },
    { word: "WINTER", zh: "冬天", emoji: "⛄", category: "ket" },
    { word: "JACKET", zh: "夹克", emoji: "🧥", category: "ket" },
    { word: "FOREST", zh: "森林", emoji: "🌲", category: "ket" },
    { word: "AIRPORT", zh: "机场", emoji: "🛫", category: "ket" },
    { word: "VILLAGE", zh: "村庄", emoji: "🏘️", category: "ket" },
  ];

  const LEVELS = {
    easy: { maxWrong: 8, revealFirst: true, minLen: 3, maxLen: 4, freeClue: true },
    normal: { maxWrong: 6, revealFirst: false, minLen: 3, maxLen: 99, freeClue: true },
    hard: { maxWrong: 6, revealFirst: false, minLen: 5, maxLen: 99, freeClue: false },
    ket: { maxWrong: 7, revealFirst: false, minLen: 5, maxLen: 99, freeClue: true, category: "ket" },
  };

  function normalizeEntry(item) {
    if (item && typeof item === "object") {
      return {
        word: String(item.word || "").toUpperCase(),
        zh: String(item.zh || ""),
        emoji: String(item.emoji || ""),
        category: String(item.category || ""),
      };
    }
    return {
      word: String(item || "").toUpperCase(),
      zh: "",
      emoji: "",
      category: "",
    };
  }

  function filterByLevel(bank, level) {
    const cfg = LEVELS[level] || LEVELS.normal;
    const list = Array.isArray(bank) ? bank : BANK;
    return list.filter((item) => {
      const entry = normalizeEntry(item);
      if (cfg.category && entry.category !== cfg.category) return false;
      const len = entry.word.length;
      return len >= cfg.minLen && len <= cfg.maxLen;
    });
  }

  function chooseEntry(words, randomFn) {
    const list = Array.isArray(words) && words.length > 0 ? words : BANK;
    const rawIndex = Math.floor(randomFn() * list.length);
    const index = Math.max(0, Math.min(list.length - 1, rawIndex));
    return normalizeEntry(list[index]);
  }

  function createMask(word, guesses) {
    let out = "";
    for (const ch of word) {
      out += guesses.has(ch) ? ch : "_";
    }
    return out;
  }

  function createGame(options = {}) {
    const randomFn = typeof options.randomFn === "function" ? options.randomFn : Math.random;
    const entry = chooseEntry(options.words, randomFn);
    const word = entry.word;
    const maxWrong = Number.isInteger(options.maxWrong) ? options.maxWrong : 6;
    const guesses = new Set();
    if (options.revealFirst && word.length > 0) {
      guesses.add(word[0]);
    }
    const mask = createMask(word, guesses);
    const status = mask === word && word.length > 0 ? "won" : "playing";

    return {
      word,
      entry,
      guesses,
      wrongGuesses: [],
      remaining: maxWrong,
      maxWrong,
      mask,
      clueShown: options.clueShown !== false,
      status,
    };
  }

  function useClue(game) {
    if (game.status !== "playing" || game.clueShown || game.remaining <= 1) {
      return game;
    }
    return {
      ...game,
      clueShown: true,
      remaining: game.remaining - 1,
    };
  }

  function guessLetter(game, input) {
    if (game.status !== "playing") {
      return game;
    }

    const letter = String(input || "").trim().slice(0, 1).toUpperCase();
    if (!/^[A-Z]$/.test(letter) || game.guesses.has(letter)) {
      return game;
    }

    const guesses = new Set(game.guesses);
    guesses.add(letter);
    const correct = game.word.includes(letter);
    const wrongGuesses = correct ? game.wrongGuesses.slice() : game.wrongGuesses.concat(letter);
    const remaining = correct ? game.remaining : Math.max(0, game.remaining - 1);
    const mask = createMask(game.word, guesses);

    let status = "playing";
    if (mask === game.word) {
      status = "won";
    } else if (remaining === 0) {
      status = "lost";
    }

    return {
      ...game,
      guesses,
      wrongGuesses,
      remaining,
      mask,
      status,
    };
  }

  return {
    CATEGORIES,
    BANK,
    LEVELS,
    filterByLevel,
    createGame,
    useClue,
    guessLetter,
  };
});
