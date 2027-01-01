/**
 * Math Escape Artist — 7 Progressive Arithmetic, Money & Intro Algebra Worlds (Ages 5-10)
 */

function makeQuips(name, extra) {
  return [
    ...extra,
    "I like hamburgers! How many burgers is 3 plus 4?!",
    `Hold it! ${name} demands you solve my math riddle!`,
    "Hehehe! My calculator is made of marshmallows!",
    "Wait up! I dropped all my shiny quarters in the maze!",
    "Quick! Count fast or I'll tickle your shoes!",
    "Math monsters love cheeseburgers AND piggy banks!",
    "Bet you can't solve these before I catch up!"
  ];
}

function makeDefeatQuips(name) {
  return [
    `Aww man! You're a total math wizard—too fast for ${name}!`,
    "Hmph! My piggy bank is empty and you escaped!",
    "No fair! You solved every single problem without breaking a sweat!",
    `Whoa! ${name} needs to go back to math class!`
  ];
}

const COINS = [
  { id: "penny", name: "Penny", cents: 1, label: "1¢", bg: "#d97745", ring: "#9a4a24", size: 42 },
  { id: "nickel", name: "Nickel", cents: 5, label: "5¢", bg: "#cbd5e1", ring: "#64748b", size: 46 },
  { id: "dime", name: "Dime", cents: 10, label: "10¢", bg: "#e2e8f0", ring: "#475569", size: 38 },
  { id: "quarter", name: "Quarter", cents: 25, label: "25¢", bg: "#cbd5e1", ring: "#334155", size: 52 },
  { id: "dollar", name: "$1 Bill", cents: 100, label: "$1", bg: "#86efac", ring: "#166534", isBill: true },
  { id: "five", name: "$5 Bill", cents: 500, label: "$5", bg: "#4ade80", ring: "#14532d", isBill: true }
];

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeNumericChoices(ans, spread = 5, suffix = "", step = 1) {
  const set = new Set([ans]);
  let guard = 0;
  while (set.size < 4 && guard < 60) {
    guard++;
    const delta = randInt(-spread, spread) * step;
    const cand = ans + delta;
    if (cand >= 0 && cand !== ans) set.add(cand);
  }
  return shuffle(Array.from(set)).map((n) => `${n}${suffix}`);
}

export function generateMathQuestion(levelId) {
  // LV 1: Counting & Addition within 10
  if (levelId === "counting") {
    const a = randInt(1, 5);
    const b = randInt(1, 5);
    const ans = a + b;
    const icons = ["🍎", "🍪", "⭐", "🍔", "🧁"];
    const icon = icons[randInt(0, icons.length - 1)];
    return {
      prompt: `${a} + ${b} = ?`,
      spoken: `What is ${a} plus ${b}?`,
      visual: `${icon.repeat(a)}  +  ${icon.repeat(b)}`,
      answer: String(ans),
      numericAnswer: String(ans),
      choices: makeNumericChoices(ans, 3)
    };
  }

  // LV 2: +/- within 20 + Visual Coin & Bill Identification
  if (levelId === "coins") {
    if (Math.random() < 0.5) {
      const coin = COINS[randInt(0, COINS.length - 1)];
      const askName = Math.random() < 0.55;
      if (askName) {
        const others = shuffle(COINS.filter((c) => c.id !== coin.id)).slice(0, 3);
        return {
          prompt: `Which coin or bill is this?`,
          spoken: `Which coin or bill is worth ${coin.label === "$1" ? "one dollar" : coin.label === "$5" ? "five dollars" : coin.cents + " cents"}?`,
          coins: [coin],
          answer: coin.name,
          choices: shuffle([coin.name, ...others.map((o) => o.name)])
        };
      }
      const others = shuffle(COINS.filter((c) => c.id !== coin.id)).slice(0, 3);
      return {
        prompt: `How much is a ${coin.name} worth?`,
        spoken: `How much is a ${coin.name} worth?`,
        coins: [{ ...coin, label: "?" }],
        answer: coin.label,
        choices: shuffle([coin.label, ...others.map((o) => o.label)])
      };
    }
    const isSub = Math.random() < 0.45;
    if (isSub) {
      const a = randInt(8, 20);
      const b = randInt(1, Math.min(9, a - 1));
      const ans = a - b;
      return {
        prompt: `${a} − ${b} = ?`,
        spoken: `What is ${a} minus ${b}?`,
        answer: String(ans),
        numericAnswer: String(ans),
        choices: makeNumericChoices(ans, 4)
      };
    }
    const a = randInt(5, 12);
    const b = randInt(2, 8);
    const ans = a + b;
    return {
      prompt: `${a} + ${b} = ?`,
      spoken: `What is ${a} plus ${b}?`,
      answer: String(ans),
      numericAnswer: String(ans),
      choices: makeNumericChoices(ans, 4)
    };
  }

  // LV 3: Skip Counting, Counting Mixed Coins & 2x/5x/10x
  if (levelId === "piggybank") {
    const roll = Math.random();
    if (roll < 0.45) {
      const combos = [
        [COINS[3], COINS[2]], // 35¢
        [COINS[3], COINS[1]], // 30¢
        [COINS[2], COINS[2], COINS[1]], // 25¢
        [COINS[3], COINS[2], COINS[2]], // 45¢
        [COINS[2], COINS[1], COINS[0], COINS[0]], // 17¢
        [COINS[3], COINS[3]], // 50¢
        [COINS[1], COINS[1], COINS[1], COINS[0]] // 16¢
      ];
      const bag = combos[randInt(0, combos.length - 1)];
      const total = bag.reduce((s, c) => s + c.cents, 0);
      return {
        prompt: `How much money is in the piggy bank?`,
        spoken: `Count all the coins! How many cents is this?`,
        coins: bag,
        answer: `${total}¢`,
        numericAnswer: String(total),
        choices: makeNumericChoices(total, 15, "¢")
      };
    }
    if (roll < 0.72) {
      const step = [2, 5, 10][randInt(0, 2)];
      const start = step * randInt(1, 5);
      const ans = start + step * 3;
      return {
        prompt: `Skip count: ${start}, ${start + step}, ${start + step * 2}, ___`,
        spoken: `Skip count! ${start}, ${start + step}, ${start + step * 2}, what comes next?`,
        answer: String(ans),
        numericAnswer: String(ans),
        choices: makeNumericChoices(ans, step * 2)
      };
    }
    const a = [2, 5, 10][randInt(0, 2)];
    const b = randInt(2, 9);
    const ans = a * b;
    return {
      prompt: `${a} × ${b} = ?`,
      spoken: `What is ${a} times ${b}?`,
      answer: String(ans),
      numericAnswer: String(ans),
      choices: makeNumericChoices(ans, 8)
    };
  }

  // LV 4: Full Multiplication Tables (3x - 9x)
  if (levelId === "tables") {
    const a = randInt(3, 9);
    const b = randInt(3, 9);
    const ans = a * b;
    return {
      prompt: `${a} × ${b} = ?`,
      spoken: `What is ${a} times ${b}?`,
      answer: String(ans),
      numericAnswer: String(ans),
      choices: makeNumericChoices(ans, 9)
    };
  }

  // LV 5: Division Facts & Making Change
  if (levelId === "register") {
    if (Math.random() < 0.45) {
      const paid = Math.random() < 0.5 ? 50 : 100;
      const cost = paid === 50 ? randInt(15, 45) : randInt(25, 85);
      const roundedCost = Math.round(cost / 5) * 5;
      const change = paid - roundedCost;
      return {
        prompt: `Snack costs ${roundedCost}¢. You pay ${paid === 100 ? "$1" : "50¢"}. Change = ?`,
        spoken: `A snack costs ${roundedCost} cents and you pay ${paid === 100 ? "one dollar" : "50 cents"}. How much change do you get back?`,
        coins: paid === 100 ? [COINS[4]] : [COINS[3], COINS[3]],
        answer: `${change}¢`,
        numericAnswer: String(change),
        choices: makeNumericChoices(change, 4, "¢", 5)
      };
    }
    const b = randInt(2, 9);
    const ans = randInt(2, 9);
    const a = b * ans;
    return {
      prompt: `${a} ÷ ${b} = ?`,
      spoken: `What is ${a} divided by ${b}?`,
      answer: String(ans),
      numericAnswer: String(ans),
      choices: makeNumericChoices(ans, 4)
    };
  }

  // LV 6: 2-Digit Mental Math & Fill-in-the-Blank Pre-Algebra
  if (levelId === "prealgebra") {
    const mode = randInt(0, 2);
    if (mode === 0) {
      const ans = randInt(3, 15);
      const add = randInt(4, 14);
      const total = ans + add;
      return {
        prompt: `___ + ${add} = ${total}`,
        spoken: `Fill in the blank! What number plus ${add} equals ${total}?`,
        visual: `📦 + ${add} = ${total}`,
        answer: String(ans),
        numericAnswer: String(ans),
        choices: makeNumericChoices(ans, 5)
      };
    }
    if (mode === 1) {
      const ans = randInt(3, 12);
      const start = ans + randInt(5, 15);
      const res = start - ans;
      return {
        prompt: `${start} − ___ = ${res}`,
        spoken: `${start} minus what number equals ${res}?`,
        visual: `${start} − 📦 = ${res}`,
        answer: String(ans),
        numericAnswer: String(ans),
        choices: makeNumericChoices(ans, 5)
      };
    }
    const mult = randInt(3, 8);
    const ans = randInt(2, 9);
    return {
      prompt: `___ × ${mult} = ${ans * mult}`,
      spoken: `What number times ${mult} equals ${ans * mult}?`,
      visual: `📦 × ${mult} = ${ans * mult}`,
      answer: String(ans),
      numericAnswer: String(ans),
      choices: makeNumericChoices(ans, 4)
    };
  }

  // LV 7: Basic Algebra (x), Fractions & Word Problems
  const mode = randInt(0, 2);
  if (mode === 0) {
    const x = randInt(3, 14);
    const k = randInt(4, 12);
    return {
      prompt: `Solve for x:   x + ${k} = ${x + k}`,
      spoken: `Solve for x! x plus ${k} equals ${x + k}. What is x?`,
      visual: `🔮 x = ?`,
      answer: String(x),
      numericAnswer: String(x),
      choices: makeNumericChoices(x, 5)
    };
  }
  if (mode === 1) {
    const m = randInt(2, 7);
    const x = randInt(2, 9);
    return {
      prompt: `Solve for x:   ${m} × x = ${m * x}`,
      spoken: `Solve for x! ${m} times x equals ${m * x}. What is x?`,
      visual: `🐉 x = ?`,
      answer: String(x),
      numericAnswer: String(x),
      choices: makeNumericChoices(x, 4)
    };
  }
  const half = randInt(3, 12);
  const whole = half * 2;
  return {
    prompt: `What is 1/2 of ${whole} golden coins?`,
    spoken: `What is one half of ${whole} golden coins?`,
    visual: `🪙 ½ of ${whole} = ?`,
    answer: String(half),
    numericAnswer: String(half),
    choices: makeNumericChoices(half, 4)
  };
}

export const LEVELS = [
  {
    id: "counting",
    index: 0,
    number: 1,
    name: "Counting Meadow",
    subtitle: "Add apples & cookies!",
    badge: "+ within 10",
    focus: "Counting & Addition within 10",
    mazeW: 13,
    mazeH: 9,
    monsterCount: 3,
    questionsNeeded: 5,
    paceSec: 34,
    bgm: "./assets/music/nursery.mp3",
    tileset: "./assets/tiles/nursery_tiles.png",
    palette: { floorA: "#fff6e8", floorB: "#fbead4", wallFill: "#89b7e5", wallTop: "#b8d9f8", wallStroke: "#3e6494", accent: "#f59e0b", badgeBg: "#fef3c7" },
    monsters: [
      { id: "teddy", name: "Counting Teddy", sprite: "./assets/sprites/monsters/sleepy-teddy.png", quips: makeQuips("Counting Teddy", ["I counted 3 cookies... wait, I ate one!", "Can you add faster than my fluffy paws?!", "One, two, three—HAMBURGER!"]), defeatQuips: makeDefeatQuips("Counting Teddy") }
    ],
    boss: { id: "duck", name: "Captain Add-a-Duck", sprite: "./assets/sprites/monsters/giant-milk-bottle.png", quips: makeQuips("Captain Add-a-Duck", ["QUACK! Add up all my rubber duckies!", "Two ducks plus two ducks equals SPLASH!", "Waddle fast! Math boss incoming!"]), defeatQuips: makeDefeatQuips("Captain Add-a-Duck") }
  },
  {
    id: "coins",
    index: 1,
    number: 2,
    name: "Coin Corner",
    subtitle: "Pennies, nickels, dimes & +/-20!",
    badge: "Coins & ±20",
    focus: "Addition/Subtraction to 20 + Coin & Bill ID",
    mazeW: 15,
    mazeH: 11,
    monsterCount: 4,
    questionsNeeded: 5,
    paceSec: 32,
    bgm: "./assets/music/elementary.mp3",
    tileset: "./assets/tiles/elementary_tiles.png",
    palette: { floorA: "#f4f6fb", floorB: "#e5ecf7", wallFill: "#4d78b8", wallTop: "#75a1de", wallStroke: "#243b63", accent: "#eab308", badgeBg: "#dbeafe" },
    monsters: [
      { id: "hamster", name: "Penny Hamster", sprite: "./assets/sprites/monsters/pop-quiz-owl.png", quips: makeQuips("Penny Hamster", ["My cheeks are full of shiny nickels!", "Quick! Tell me what a dime is worth!", "Squeak! Is a quarter 25 cents?!"]), defeatQuips: makeDefeatQuips("Penny Hamster") }
    ],
    boss: { id: "mimic", name: "Piggy-Bank Mimic", sprite: "./assets/sprites/monsters/backpack-mimic.png", quips: makeQuips("Piggy-Bank Mimic", ["CLINK CLANK! Identify my shiny coins!", "I swallowed a five-dollar bill!", "Open wide for subtraction!"]), defeatQuips: makeDefeatQuips("Piggy-Bank Mimic") }
  },
  {
    id: "piggybank",
    index: 2,
    number: 3,
    name: "Piggy-Bank Market",
    subtitle: "Count mixed coins & 2×/5×/10×!",
    badge: "Money & 2×/5×",
    focus: "Mixed Coin Counting, Skip Counting & 2×/5×/10×",
    mazeW: 17,
    mazeH: 13,
    monsterCount: 4,
    questionsNeeded: 6,
    paceSec: 31,
    bgm: "./assets/music/elementary.mp3",
    tileset: "./assets/tiles/highschool_tiles.png",
    palette: { floorA: "#f3f4f6", floorB: "#e5e7eb", wallFill: "#4f6d9a", wallTop: "#7393c2", wallStroke: "#25344d", accent: "#10b981", badgeBg: "#d1fae5" },
    monsters: [
      { id: "locker", name: "Quarter Goblin", sprite: "./assets/sprites/monsters/printer-goblin.png", quips: makeQuips("Quarter Goblin", ["Two quarters make 50 cents—can you count the rest?!", "5, 10, 15, 20—HERE I COME!", "Count my piggy bank before I nab your lunch!"]), defeatQuips: makeDefeatQuips("Quarter Goblin") }
    ],
    boss: { id: "mimic2", name: "Market Vault Boss", sprite: "./assets/sprites/monsters/backpack-mimic.png", quips: makeQuips("Market Vault Boss", ["Count those coins! No calculators allowed!", "Skip count by 5s as fast as you can!", "Time to pay up in multiplication!"]), defeatQuips: makeDefeatQuips("Market Vault Boss") }
  },
  {
    id: "tables",
    index: 3,
    number: 4,
    name: "Times-Table Tower",
    subtitle: "Master 3× through 9×!",
    badge: "3×–9× Tables",
    focus: "Full Multiplication Tables (3× to 9×)",
    mazeW: 19,
    mazeH: 13,
    monsterCount: 4,
    questionsNeeded: 6,
    paceSec: 29,
    bgm: "./assets/music/nursery.mp3",
    tileset: "./assets/tiles/college_tiles.png",
    palette: { floorA: "#faf5eb", floorB: "#efe4d1", wallFill: "#8b5a3c", wallTop: "#b57c58", wallStroke: "#4a2c1a", accent: "#d97706", badgeBg: "#fef3c7" },
    monsters: [
      { id: "espresso", name: "Times-Table Imp", sprite: "./assets/sprites/monsters/espresso-imp.png", quips: makeQuips("Times-Table Imp", ["7 times 8! Don't hesitate!", "Zoom zoom! Multiply your speed!", "I drank 6 cups of cocoa times 2!"]), defeatQuips: makeDefeatQuips("Times-Table Imp") }
    ],
    boss: { id: "dragon", name: "Professor Multiply", sprite: "./assets/sprites/monsters/chubby-dragon.png", quips: makeQuips("Professor Multiply", ["ROAR! Show me your 9s times tables!", "Fire-breathing multiplication coming through!", "Can you out-multiply a dragon?!"]), defeatQuips: makeDefeatQuips("Professor Multiply") }
  },
  {
    id: "register",
    index: 4,
    number: 5,
    name: "Cash-Register Castle",
    subtitle: "Division & making change!",
    badge: "÷ & Change",
    focus: "Division Facts & Making Change",
    mazeW: 21,
    mazeH: 15,
    monsterCount: 5,
    questionsNeeded: 6,
    paceSec: 29,
    bgm: "./assets/music/elementary.mp3",
    tileset: "./assets/tiles/workplace_tiles.png",
    palette: { floorA: "#eef2f6", floorB: "#dfe7ef", wallFill: "#5c6f82", wallTop: "#8399ae", wallStroke: "#2c3844", accent: "#0ea5e9", badgeBg: "#e0f2fe" },
    monsters: [
      { id: "printer", name: "Cash-Register Phantom", sprite: "./assets/sprites/monsters/printer-goblin.png", quips: makeQuips("Cash-Register Phantom", ["KA-CHING! Make exact change for my burger!", "Divide 24 donuts among 4 hungry monsters!", "Receipt paper jam! Solve division to escape!"]), defeatQuips: makeDefeatQuips("Cash-Register Phantom") }
    ],
    boss: { id: "vamp", name: "Count Change-ula", sprite: "./assets/sprites/monsters/count-snackula.png", quips: makeQuips("Count Change-ula", ["I vant to count your change! Ah ah ah!", "Divide cleanly or I'll keep the quarters!", "A true math hero knows division!"]), defeatQuips: makeDefeatQuips("Count Change-ula") }
  },
  {
    id: "prealgebra",
    index: 5,
    number: 6,
    name: "Mystery-Box Lab",
    subtitle: "Fill in the blank pre-algebra!",
    badge: "___ + 7 = 15",
    focus: "Fill-in-the-Blank Pre-Algebra",
    mazeW: 21,
    mazeH: 15,
    monsterCount: 5,
    questionsNeeded: 6,
    paceSec: 28,
    bgm: "./assets/music/boss.mp3",
    tileset: "./assets/tiles/dungeon_tiles.png",
    palette: { floorA: "#e6e2ec", floorB: "#d6d0e0", wallFill: "#5e5478", wallTop: "#7f73a1", wallStroke: "#2e2740", accent: "#f97316", badgeBg: "#ffedd5" },
    monsters: [
      { id: "slime", name: "Mystery-Box Slime", sprite: "./assets/sprites/monsters/chubby-dragon.png", quips: makeQuips("Mystery-Box Slime", ["What's hiding inside the mystery box?!", "Blank plus 7 equals 15—solve it!", "Squish! Pre-algebra powers activate!"]), defeatQuips: makeDefeatQuips("Mystery-Box Slime") }
    ],
    boss: { id: "dragon2", name: "Puzzle Dragon", sprite: "./assets/sprites/monsters/chubby-dragon.png", quips: makeQuips("Puzzle Dragon", ["Crack the missing numbers to unlock my vault!", "Fill in the blank before I sneeze glitter!", "Mystery math boss battle!"]), defeatQuips: makeDefeatQuips("Puzzle Dragon") }
  },
  {
    id: "algebra",
    index: 6,
    number: 7,
    name: "Algebra Dragon's Vault",
    subtitle: "Solve for x & fractions!",
    badge: "Solve for x",
    focus: "Basic Algebra (x) & Simple Fractions",
    mazeW: 23,
    mazeH: 17,
    monsterCount: 5,
    questionsNeeded: 7,
    paceSec: 28,
    bgm: "./assets/music/boss.mp3",
    tileset: "./assets/tiles/vampire_tiles.png",
    palette: { floorA: "#f2e7ee", floorB: "#e5d5df", wallFill: "#742a4a", wallTop: "#9b3d66", wallStroke: "#3b1124", accent: "#a855f7", badgeBg: "#f3e8ff" },
    monsters: [
      { id: "slime2", name: "Variable Knight", sprite: "./assets/sprites/monsters/chubby-dragon.png", quips: makeQuips("Variable Knight", ["What is x?! Even I forgot!", "Half of 20 golden coins is...?", "Algebra is just a treasure hunt for x!"]), defeatQuips: makeDefeatQuips("Variable Knight") }
    ],
    boss: { id: "count", name: "Grand Algebra Count", sprite: "./assets/sprites/monsters/count-snackula.png", quips: makeQuips("Grand Algebra Count", ["Final boss! Solve for x to win the Grand Victory!", "I hid x behind my purple cape!", "Show me your ultimate math mastery!"]), defeatQuips: makeDefeatQuips("Grand Algebra Count") }
  }
];

export function getLevel(id) {
  return LEVELS.find((l) => l.id === id) || LEVELS[0];
}
