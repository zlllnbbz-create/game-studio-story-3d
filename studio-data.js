/* ============================================================================
   CLEAN-ROOM GAME STUDIO SIMULATION DATASET (studio-data.js)
   100% Original Code & Balanced Progression Tables:
   - 8 Hardware Platforms + Custom In-House Console ("幻影自研殿堂机")
   - 8 Genres x 10 Themes = 80 Affinity Matrix Combinations
   - 8 Job Classes (incl. Hardware Engineer), 12 Recruitable Staff, 6 Trainings
   - 6 Contract Commissions, 3 Office Expansion Tiers & 6 3D Studio Facilities
   ============================================================================ */
(function () {
  'use strict';

  const CONSOLES = [
    { id: 'pc88', name: 'PC-88 微机平台', maker: '开源微机联盟', licenseCost: 0, devFee: 2500, share: 18, unitProfit: 22, unlockYear: 1, licensed: true },
    { id: 'fc8', name: '红白 8-Bit 家用机', maker: '任天电子', licenseCost: 12000, devFee: 4500, share: 28, unitProfit: 26, unlockYear: 1, licensed: false },
    { id: 'gbp', name: '掌上微星便携机', maker: '任天电子', licenseCost: 18000, devFee: 5200, share: 33, unitProfit: 25, unlockYear: 1, licensed: false },
    { id: 'sfc16', name: '超任 16-Bit 彩机', maker: '超级娱乐社', licenseCost: 35000, devFee: 8500, share: 41, unitProfit: 30, unlockYear: 2, licensed: false },
    { id: 'psx32', name: '32-Bit 激光光盘机', maker: '索霓互动', licenseCost: 62000, devFee: 13500, share: 49, unitProfit: 34, unlockYear: 2, licensed: false },
    { id: 'motion', name: '双屏体感次世代', maker: '未来娱乐研', licenseCost: 95000, devFee: 18000, share: 56, unitProfit: 37, unlockYear: 3, licensed: false },
    { id: 'cloud', name: '超清光追云主机', maker: '寰宇矩阵', licenseCost: 145000, devFee: 25000, share: 64, unitProfit: 42, unlockYear: 4, licensed: false },
    { id: 'custom', name: '★ 幻影自研殿堂主机', maker: '本社自主研发', licenseCost: 180000, devFee: 16000, share: 78, unitProfit: 52, unlockYear: 1, licensed: false, isCustom: true, reqRes: 55 }
  ];

  const GENRES = [
    { id: 'rpg', name: 'RPG 角色扮演', baseCost: 4200, weights: [1.1, 1.25, 1.15, 1.1] },
    { id: 'sim', name: '模拟经营建造', baseCost: 3800, weights: [1.25, 1.3, 1.0, 0.95] },
    { id: 'act', name: '动作闯关冒险', baseCost: 3600, weights: [1.3, 1.0, 1.25, 1.05] },
    { id: 'slg', name: '策略战棋推演', baseCost: 4000, weights: [1.2, 1.25, 1.0, 1.0] },
    { id: 'adv', name: '悬疑文字解谜', baseCost: 3100, weights: [1.05, 1.35, 1.05, 1.15] },
    { id: 'rhy', name: '音游节奏律动', baseCost: 3500, weights: [1.2, 1.05, 1.1, 1.4] },
    { id: 'stg', name: '弹幕射击空战', baseCost: 3300, weights: [1.25, 0.95, 1.25, 1.1] },
    { id: 'spt', name: '热血竞速体育', baseCost: 3700, weights: [1.3, 0.95, 1.2, 1.05] }
  ];

  const THEMES = [
    { id: 'fantasy', name: '剑与奇幻勇者', pop: 1.22 },
    { id: 'cyber', name: '赛博霓虹科幻', pop: 1.2 },
    { id: 'history', name: '三国战国风云', pop: 1.18 },
    { id: 'campus', name: '青春学园物语', pop: 1.14 },
    { id: 'cuisine', name: '中华美食料理', pop: 1.16 },
    { id: 'ninja', name: '忍者武侠江湖', pop: 1.17 },
    { id: 'horror', name: '都市怪谈惊魂', pop: 1.15 },
    { id: 'idol', name: '闪耀偶像养成', pop: 1.16 },
    { id: 'pirate', name: '七海秘宝海贼', pop: 1.19 },
    { id: 'mecha', name: '重装机甲怪兽', pop: 1.21 }
  ];

  /* Curated Great & Amazing Combinations (plus deterministic fallback for all 80 pairs) */
  const AMAZING_PAIRS = new Set([
    'rpg_fantasy', 'rpg_pirate', 'rpg_cyber',
    'sim_cuisine', 'sim_idol', 'sim_campus',
    'act_ninja', 'act_mecha',
    'slg_history', 'slg_mecha',
    'adv_horror', 'adv_campus',
    'rhy_idol', 'stg_cyber', 'stg_mecha', 'spt_campus'
  ]);

  const GOOD_PAIRS = new Set([
    'rpg_history', 'rpg_ninja', 'sim_history', 'sim_pirate', 'sim_fantasy',
    'act_fantasy', 'act_pirate', 'act_cyber', 'slg_fantasy', 'slg_cyber',
    'adv_cyber', 'adv_history', 'rhy_campus', 'rhy_cyber', 'spt_mecha'
  ]);

  function getAffinity(genreId, themeId) {
    const key = `${genreId}_${themeId}`;
    if (AMAZING_PAIRS.has(key)) {
      return { rank: '★ 绝妙神作组合', mult: 1.35, salesMult: 1.42, tag: 'amazing' };
    }
    if (GOOD_PAIRS.has(key)) {
      return { rank: '◎ 相性拔群', mult: 1.18, salesMult: 1.22, tag: 'good' };
    }
    const h = (genreId.charCodeAt(0) * 7 + themeId.charCodeAt(0) * 13) % 4;
    if (h <= 2) {
      return { rank: '○ 契合稳健', mult: 1.04, salesMult: 1.05, tag: 'normal' };
    }
    return { rank: '△ 剑走偏锋', mult: 0.9, salesMult: 0.88, tag: 'niche' };
  }

  const JOBS = [
    { id: 'coder', name: '程序员', salary: 950, bonus: [1.3, 0.9, 0.85, 0.85], cost: 1500 },
    { id: 'writer', name: '企划师', salary: 950, bonus: [0.9, 1.35, 0.9, 0.9], cost: 1500 },
    { id: 'artist', name: '原画师', salary: 1050, bonus: [0.85, 0.95, 1.38, 0.9], cost: 1800 },
    { id: 'composer', name: '作曲家', salary: 1050, bonus: [0.85, 0.9, 0.9, 1.4], cost: 1800 },
    { id: 'director', name: '游戏总监', salary: 1650, bonus: [1.2, 1.28, 1.15, 1.15], cost: 4200, minLv: 3 },
    { id: 'producer', name: '金牌制作人', salary: 2100, bonus: [1.28, 1.32, 1.28, 1.28], cost: 6500, minLv: 4 },
    { id: 'hardware', name: '★ 硬件工程师', salary: 2450, bonus: [1.45, 1.15, 1.2, 1.15], cost: 8500, minLv: 3, reqRes: 20 },
    { id: 'mascot', name: '★ 金甲机人大师', salary: 2900, bonus: [1.5, 1.5, 1.5, 1.5], cost: 12000, minLv: 5 }
  ];

  const CANDIDATES = [
    { id: 'st1', name: '林拓海', job: 'coder', lv: 1, code: 46, scen: 32, art: 24, snd: 22, maxStam: 100, hireCost: 0, hired: true, model: 'char_male', color: '#2f96e8' },
    { id: 'st2', name: '苏晴空', job: 'writer', lv: 1, code: 28, scen: 48, art: 34, snd: 26, maxStam: 100, hireCost: 0, hired: true, model: 'char_female', color: '#ef5744' },
    { id: 'st3', name: '白石绘里', job: 'artist', lv: 1, code: 24, scen: 30, art: 50, snd: 28, maxStam: 100, hireCost: 0, hired: true, model: 'char_female', color: '#45bf43' },
    { id: 'st4', name: '久石弦音', job: 'composer', lv: 1, code: 26, scen: 28, art: 26, snd: 52, maxStam: 100, hireCost: 3800, hired: false, model: 'char_staff', color: '#8c5ce6' },
    { id: 'st5', name: '陈极客', job: 'coder', lv: 2, code: 66, scen: 40, art: 32, snd: 30, maxStam: 110, hireCost: 6200, hired: false, model: 'char_male', color: '#1864ab' },
    { id: 'st6', name: '神谷龙一', job: 'director', lv: 2, code: 58, scen: 68, art: 54, snd: 48, maxStam: 115, hireCost: 9800, hired: false, model: 'char_staff', color: '#d9480f' },
    { id: 'st7', name: '天野幻羽', job: 'artist', lv: 3, code: 42, scen: 52, art: 84, snd: 55, maxStam: 115, hireCost: 13500, hired: false, model: 'char_female', color: '#e64980' },
    { id: 'st8', name: '坂本律', job: 'composer', lv: 3, code: 40, scen: 50, art: 48, snd: 88, maxStam: 115, hireCost: 14200, hired: false, model: 'char_male', color: '#7048e8' },
    { id: 'st9', name: '工藤硅谷', job: 'hardware', lv: 3, code: 86, scen: 56, art: 52, snd: 50, maxStam: 125, hireCost: 22000, hired: false, model: 'char_vip', color: '#f08c00' },
    { id: 'st10', name: '小岛秀梦', job: 'producer', lv: 4, code: 82, scen: 96, art: 86, snd: 80, maxStam: 130, hireCost: 32000, hired: false, model: 'char_staff', color: '#c92a2a' },
    { id: 'st11', name: '宫本创世', job: 'producer', lv: 4, code: 90, scen: 94, art: 88, snd: 86, maxStam: 135, hireCost: 42000, hired: false, model: 'char_male', color: '#2b8a3e' },
    { id: 'st12', name: '金甲机人G', job: 'mascot', lv: 5, code: 118, scen: 115, art: 112, snd: 112, maxStam: 150, hireCost: 65000, hired: false, model: 'char_vip', color: '#ffca38' }
  ];

  const TRAININGS = [
    { id: 'tr_code', name: '算法精研手册', costCash: 1600, costRes: 3, gain: [10, 2, 1, 1], desc: '编程大幅提升 (+10 编程)' },
    { id: 'tr_scen', name: '经典电影观摩', costCash: 1600, costRes: 3, gain: [2, 10, 2, 1], desc: '剧本构思飞跃 (+10 剧本)' },
    { id: 'tr_art', name: '美术馆写生课', costCash: 1800, costRes: 3, gain: [1, 2, 11, 1], desc: '原画审美突破 (+11 美术)' },
    { id: 'tr_snd', name: '交响乐厅鉴赏', costCash: 1800, costRes: 3, gain: [1, 1, 2, 11], desc: '编曲律动进阶 (+11 音乐)' },
    { id: 'tr_all', name: '海外 GDC 峰会', costCash: 5200, costRes: 8, gain: [9, 9, 9, 9], desc: '全维能力飞跃 (四维 +9 & 升级)' }
  ];

  const CONTRACTS = [
    { id: 'ct1', name: '制作复古手机彩铃', rewardCash: 6800, rewardRes: 4, workNeed: 55, desc: '低门槛快速回血外包' },
    { id: 'ct2', name: '百货触摸屏导览软件', rewardCash: 11500, rewardRes: 6, workNeed: 90, desc: '稳健补充研发周转金' },
    { id: 'ct3', name: '街机厅主板驱动移植', rewardCash: 18500, rewardRes: 10, workNeed: 140, desc: '高额赏金与研究资料回报' },
    { id: 'ct4', name: '次世代 3D 物理中间件', rewardCash: 32000, rewardRes: 16, workNeed: 220, desc: '适合精英团队的大型技术委托' }
  ];

  const OFFICE_TIERS = [
    { lv: 1, name: 'Lv.1 街角车库创客室', maxSeats: 4, upgradeCost: 0, span: 5.8 },
    { lv: 2, name: 'Lv.2 商业大厦研发层', maxSeats: 6, upgradeCost: 26000, span: 7.0 },
    { lv: 3, name: 'Lv.3 秋叶原摩天总部', maxSeats: 8, upgradeCost: 68000, span: 8.2 }
  ];

  const STUDIO_PROPS = [
    { id: 'up_vending', name: '元气能量饮料站', cost: 4200, bonusText: '全员体力恢复速度 +25%', model: 'vending', unlocked: true },
    { id: 'up_books', name: '游戏设计典籍书墙', cost: 5800, bonusText: '消 Bug 转化研究点概率 +30%', model: 'bookcase', unlocked: false },
    { id: 'up_sofa', name: '真皮午休冥想沙发', cost: 7500, bonusText: '全员体力上限与回复 +30%', model: 'sofa', unlocked: false },
    { id: 'up_arcade', name: '街机实机试玩角', cost: 9600, bonusText: '开发产出趣味性气泡 +18%', model: 'arcade', unlocked: false },
    { id: 'up_claw', name: '周边扭蛋展示机', cost: 12500, bonusText: '每周粉丝自然增长 +25%', model: 'claw_machine', unlocked: false },
    { id: 'up_trophy', name: '黄金百万殿堂陈列台', cost: 18000, bonusText: '全员四维灵感爆发率 +25%', model: 'chest', unlocked: false }
  ];

  const TITLE_PREFIX = ['梦幻', '超时空', '热血', '传说之', '星际', '口袋', '极速', '幻想', '无双', '终极'];
  const TITLE_SUFFIX = ['物语', '编年史', '大冒险', '战记', '幻想曲', '纪元', '狂想', '传说', '新世界', '行动'];

  function suggestTitle(genreId, themeId, seqNum = 1) {
    const g = GENRES.find((x) => x.id === genreId);
    const t = THEMES.find((x) => x.id === themeId);
    const p = TITLE_PREFIX[(genreId.charCodeAt(0) + themeId.charCodeAt(1)) % TITLE_PREFIX.length];
    const s = TITLE_SUFFIX[(genreId.charCodeAt(2) + themeId.charCodeAt(0)) % TITLE_SUFFIX.length];
    const core = t ? t.name.slice(0, 2) : (g ? g.name.slice(0, 2) : '幻影');
    return `${p}${core}${s}${seqNum > 1 ? ` ${seqNum}` : ''}`;
  }

  window.STUDIO_DATA = {
    CONSOLES,
    GENRES,
    THEMES,
    JOBS,
    CANDIDATES,
    TRAININGS,
    CONTRACTS,
    OFFICE_TIERS,
    STUDIO_PROPS,
    getAffinity,
    suggestTitle
  };
})();
