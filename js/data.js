export const BALL_COLORS = {
  0: '#f8fafc', // Cue ball
  1: '#facc15', // Yellow solid
  2: '#2563eb', // Blue solid
  3: '#dc2626', // Red solid
  4: '#7c3aed', // Purple solid
  5: '#ea580c', // Orange solid
  6: '#16a34a', // Green solid
  7: '#991b1b', // Maroon solid
  8: '#111827', // Black 8-ball
  9: '#facc15', // Yellow stripe
  10: '#2563eb',
  11: '#dc2626',
  12: '#7c3aed',
  13: '#ea580c',
  14: '#16a34a',
  15: '#991b1b'
};

export const CUES = [
  {
    id: 'classic',
    name: '經典楓木球桿',
    emoji: '🪵',
    unlockWins: 0,
    shaft: '#f3d5a5',
    butt: '#7c2d12',
    accent: '#fbbf24',
    guideBonus: 1.0,
    desc: '溫潤好打的傳統撞球館楓木桿，手感最自然。'
  },
  {
    id: 'jade',
    name: '翠綠玉石球桿',
    emoji: '💚',
    unlockWins: 1,
    shaft: '#e2f8ee',
    butt: '#065f46',
    accent: '#34d399',
    guideBonus: 1.15,
    desc: '延長瞄準線 +15%，切球進袋超穩健！'
  },
  {
    id: 'neon',
    name: '紫金霓虹球桿',
    emoji: '⚡',
    unlockWins: 2,
    shaft: '#e0e7ff',
    butt: '#4c1d95',
    accent: '#22d3ee',
    guideBonus: 1.25,
    desc: '復古霓虹撞球館招牌限定桿，電光瞄準超帥氣！'
  },
  {
    id: 'carbon',
    name: '碳纖黑武士桿',
    emoji: '🖤',
    unlockWins: 4,
    shaft: '#334155',
    butt: '#0f172a',
    accent: '#38bdf8',
    guideBonus: 1.35,
    desc: '低偏移碳纖維神桿，拉桿下塞精準如雷射！'
  },
  {
    id: 'flame',
    name: '赤炎龍紋球桿',
    emoji: '🔥',
    unlockWins: 6,
    shaft: '#fef3c7',
    butt: '#991b1b',
    accent: '#f97316',
    guideBonus: 1.45,
    desc: '開球炸裂威力感滿點，氣勢壓倒全場對手！'
  },
  {
    id: 'gold',
    name: '傳說黃金球王桿',
    emoji: '👑',
    unlockWins: 8,
    shaft: '#fef9c3',
    butt: '#b45309',
    accent: '#fde047',
    guideBonus: 1.6,
    desc: '制霸霓虹撞球館的終極黃金紀念球桿！'
  }
];

export const TRICK_LEVELS = [
  {
    id: 1,
    name: '第 1 關：開門紅直線球',
    shotsLimit: 3,
    tip: '瞄準 1 號與 2 號球輕鬆推入角落袋，體驗絲滑手感！',
    cue: { x: 220, y: 220 },
    balls: [
      { n: 1, x: 520, y: 120 },
      { n: 2, x: 540, y: 318 }
    ]
  },
  {
    id: 2,
    name: '第 2 關：拉桿定竿考驗',
    shotsLimit: 3,
    tip: '試著在右側「母球下塞盤」點下方設「拉桿」，進 3 號球後母球會乖乖停住！',
    cue: { x: 200, y: 220 },
    balls: [
      { n: 3, x: 420, y: 220 },
      { n: 8, x: 645, y: 95 }
    ]
  },
  {
    id: 3,
    name: '第 3 關：雙中袋精準切球',
    shotsLimit: 4,
    tip: '利用虛線輔助線找到兩個中袋的完美切球點！',
    cue: { x: 185, y: 220 },
    balls: [
      { n: 4, x: 375, y: 125 },
      { n: 5, x: 385, y: 315 },
      { n: 6, x: 590, y: 220 }
    ]
  },
  {
    id: 4,
    name: '第 4 關：組合球借力打力',
    shotsLimit: 3,
    tip: '直接瞄準前球把袋口 8 號球一發撞進底袋，超有成就感！',
    cue: { x: 210, y: 270 },
    balls: [
      { n: 1, x: 520, y: 155 },
      { n: 8, x: 650, y: 98 }
    ]
  },
  {
    id: 5,
    name: '第 5 關：三球直線清台',
    shotsLimit: 4,
    tip: '善用「推桿（點上方）」讓母球自然往前滾到下一顆球的好角度！',
    cue: { x: 160, y: 140 },
    balls: [
      { n: 2, x: 340, y: 100 },
      { n: 6, x: 560, y: 100 },
      { n: 9, x: 635, y: 330 }
    ]
  },
  {
    id: 6,
    name: '第 6 關：黃金鑽石四人陣',
    shotsLimit: 5,
    tip: '4 顆球排成菱形，大力開散或精準各個擊破都能清台！',
    cue: { x: 200, y: 220 },
    balls: [
      { n: 1, x: 460, y: 220 },
      { n: 2, x: 515, y: 175 },
      { n: 3, x: 515, y: 265 },
      { n: 8, x: 570, y: 220 }
    ]
  },
  {
    id: 7,
    name: '第 7 關：庫邊閃避藝術',
    shotsLimit: 5,
    tip: '先收掉近袋球清出路線，再一舉拿下遠端目標球！',
    cue: { x: 155, y: 320 },
    balls: [
      { n: 5, x: 360, y: 335 },
      { n: 7, x: 580, y: 340 },
      { n: 10, x: 615, y: 110 },
      { n: 11, x: 240, y: 105 }
    ]
  },
  {
    id: 8,
    name: '第 8 關：霓虹球王五球清台',
    shotsLimit: 6,
    tip: '終極 5 球清台考驗！過關直接晉升撞球館傳說球王！',
    cue: { x: 185, y: 220 },
    balls: [
      { n: 1, x: 378, y: 112 },
      { n: 3, x: 382, y: 328 },
      { n: 4, x: 560, y: 148 },
      { n: 6, x: 560, y: 292 },
      { n: 8, x: 635, y: 220 }
    ]
  }
];
