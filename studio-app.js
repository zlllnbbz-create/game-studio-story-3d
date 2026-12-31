/* ============================================================================
   STUDIO DEV STORY 3D — CORE SIMULATION & UI CONTROLLER (studio-app.js)
   100% Clean-Room Implementation of the Classic Game Studio Loop:
   - 4-Phase Game Dev (Proposal -> Art -> Music -> Debug/Gold Master)
   - Staff Stamina & Physical 3D Desk-to-Lounge Walk Cycles
   - 80 Genre x Theme Affinity Matrix + Genre Leveling + Hall-of-Fame Sequels
   - 8 Job Classes incl. Hardware Engineer -> Custom Console R&D
   - 4-Critic Magazine Review, 12-Week Live Sales Chart, Gamedex Expo & GOTY
   ============================================================================ */
(function () {
  'use strict';

  const DATA = window.STUDIO_DATA;
  const STORAGE_KEY = 'studio_dev_story_3d_cleanroom_v1';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  class StudioAudio {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }
    ensure() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) this.ctx = new Ctx();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    tone(freq, dur = 0.06, type = 'triangle', vol = 0.05, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime + delay;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.015);
    }
    pop() { this.tone(784, 0.045, 'sine', 0.04); }
    bugFix() {
      this.tone(987.77, 0.04, 'square', 0.028, 0);
      this.tone(1318.5, 0.06, 'square', 0.03, 0.04);
    }
    cash() {
      this.tone(1046.5, 0.045, 'square', 0.03, 0);
      this.tone(1567.98, 0.08, 'square', 0.034, 0.045);
    }
    fanfare() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        this.tone(f, 0.13, 'triangle', 0.065, i * 0.08);
      });
    }
    warn() { this.tone(220, 0.09, 'sawtooth', 0.038); }
  }

  const sfx = new StudioAudio();

  function makeFreshState() {
    const genreLevels = {};
    DATA.GENRES.forEach((g) => { genreLevels[g.id] = { lv: 1, count: 0 }; });

    return {
      version: 1,
      cash: 28500,
      res: 18,
      fans: 260,
      trophies: 0,
      year: 1,
      month: 4,
      week: 1,
      weekAcc: 0,
      speed: 1,
      pixelMode: false,
      sound: true,
      officeLv: 1,
      unlockedProps: ['up_vending'],
      licensedConsoles: ['pc88'],
      customConsoleProg: 0,
      genreLevels,
      discoveredCombos: {},
      staff: DATA.CANDIDATES.map((c) => ({
        id: c.id,
        name: c.name,
        job: c.job,
        lv: c.lv,
        code: c.code,
        scen: c.scen,
        art: c.art,
        snd: c.snd,
        stam: c.maxStam,
        maxStam: c.maxStam,
        hireCost: c.hireCost,
        hired: c.hired,
        model: c.model,
        color: c.color
      })),
      activeJob: null,
      activeSales: null,
      sequelSeed: null,
      works: [],
      news: [
        '📰 创刊号：工作室在街角车库正式挂牌！先立项首部 PC-88 作品或承接外包积累资金吧！',
        '💡 研发秘诀：挑选契合的「类型×题材」并指派高属性监督，总评达 32 分即可荣登殿堂！',
        '🔧 终极目标：将骨干培养至 Lv.3 转职【硬件工程师】，即可自主研发统治业界的自研主机！'
      ]
    };
  }

  let st = makeFreshState();
  let dio = null;

  const rt = {
    actors: [],
    floaters: [],
    hypeTimer: 0,
    resetConfirm: false
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.staff) && parsed.genreLevels) {
        st = Object.assign(makeFreshState(), parsed);
      }
    } catch (_e) {
      st = makeFreshState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (_e) {
      // Ignore storage quota
    }
  }

  function pushNews(text) {
    if (st.news[0] !== text) {
      st.news.unshift(text);
      if (st.news.length > 6) st.news.pop();
    }
    const box = document.getElementById('news-ticker-grid');
    if (box) {
      box.textContent = '';
      st.news.slice(0, 3).forEach((n) => {
        const d = document.createElement('div');
        d.className = 'news-item';
        d.textContent = n;
        box.appendChild(d);
      });
    }
  }

  function toast(msg) {
    const el = document.getElementById('toast-pop');
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('is-visible'), 3200);
  }

  function addFloater(x, z, text, bg = '#fff7cc', fg = '#361c04') {
    if (rt.floaters.length > 22) rt.floaters.shift();
    rt.floaters.push({ x, y: 1.15, z, text, bg, fg, life: 1.35 });
  }

  function getMaxSeats() {
    const tier = DATA.OFFICE_TIERS.find((t) => t.lv === st.officeLv) || DATA.OFFICE_TIERS[0];
    return tier.maxSeats;
  }

  function getHiredStaff() {
    return st.staff.filter((s) => s.hired).slice(0, getMaxSeats());
  }

  function hasProp(propId) {
    return st.unlockedProps.includes(propId);
  }

  /* ==========================================================================
     3D DEVELOPER ACTORS & OFFICE SYNCHRONIZATION
     ========================================================================== */
  function rebuild3DOfficeAndActors() {
    if (!dio || !dio.ready) return;
    dio.buildStudioOffice(st.officeLv, st.unlockedProps, st.trophies);

    while (dio.actorGroup.children.length > 0) {
      dio.actorGroup.remove(dio.actorGroup.children[0]);
    }
    rt.actors = [];

    const hired = getHiredStaff();
    hired.forEach((emp, idx) => {
      const seat = dio.seatCoords[idx] || dio.seatCoords[0];
      const rig = dio.spawnDeveloperActor(emp.model, emp.color, emp.job === 'mascot');
      rig.root.position.set(seat.x, 0.06, seat.z + 0.24);
      rig.root.rotation.y = Math.PI + seat.rot;
      rig.play('interact-right');
      dio.actorGroup.add(rig.root);

      rt.actors.push({
        staffId: emp.id,
        seatIdx: idx,
        rig,
        x: seat.x,
        z: seat.z + 0.24,
        state: 'desk', // 'desk' | 'to_break' | 'resting' | 'to_desk'
        targetX: seat.x,
        targetZ: seat.z + 0.24,
        workCooldown: 0.7 + idx * 0.25,
        emote: null,
        emoteTimer: 0
      });
    });

    const tierInfo = DATA.OFFICE_TIERS.find((t) => t.lv === st.officeLv);
    document.getElementById('office-badge').textContent = `${tierInfo.name} · 在职 ${hired.length}/${tierInfo.maxSeats} 工位`;
  }

  /* ==========================================================================
     PROPOSAL COST & AFFINITY PREVIEW
     ========================================================================== */
  function calcProposalCost() {
    const cid = document.getElementById('dev-console-sel').value || 'pc88';
    const gid = document.getElementById('dev-genre-sel').value || 'rpg';
    const pol = document.getElementById('dev-policy-sel').value || 'normal';
    const con = DATA.CONSOLES.find((c) => c.id === cid) || DATA.CONSOLES[0];
    const gen = DATA.GENRES.find((g) => g.id === gid) || DATA.GENRES[0];
    const polMult = pol === 'deluxe' ? 1.8 : (pol === 'rush' ? 0.9 : 1.0);
    return Math.round((con.devFee + gen.baseCost) * polMult);
  }

  function updateProposalPreview() {
    const gid = document.getElementById('dev-genre-sel').value || 'rpg';
    const tid = document.getElementById('dev-theme-sel').value || 'fantasy';
    const cost = calcProposalCost();
    document.getElementById('dev-cost-label').textContent = `预估预算 ¥${cost.toLocaleString()}`;

    const key = `${gid}_${tid}`;
    const hint = document.getElementById('dev-affinity-hint');
    if (st.discoveredCombos[key]) {
      const af = DATA.getAffinity(gid, tid);
      hint.textContent = `历史记录：${af.rank}（属性产出 ×${af.mult} · 销量 ×${af.salesMult}）`;
      hint.style.color = af.tag === 'amazing' ? '#b55b00' : '#1e7e1b';
    } else {
      hint.textContent = '相性预测：？ 尚未发售过的新组合（完成后记入相性图鉴）';
      hint.style.color = 'var(--ink-muted)';
    }
  }

  function randomizeTitle() {
    const gid = document.getElementById('dev-genre-sel').value || 'rpg';
    const tid = document.getElementById('dev-theme-sel').value || 'fantasy';
    const seq = st.sequelSeed ? st.sequelSeed.seqNum : 1;
    document.getElementById('dev-title-input').value = DATA.suggestTitle(gid, tid, seq);
  }

  function startGameDevelopment() {
    if (st.activeJob) {
      sfx.warn();
      toast('当前已有研发或外包项目正在进行中！');
      return;
    }
    const cid = document.getElementById('dev-console-sel').value;
    const gid = document.getElementById('dev-genre-sel').value;
    const tid = document.getElementById('dev-theme-sel').value;
    const pol = document.getElementById('dev-policy-sel').value;
    const leadId = document.getElementById('dev-lead-sel').value;
    const title = (document.getElementById('dev-title-input').value || '').trim() || DATA.suggestTitle(gid, tid);

    const cost = calcProposalCost();
    if (st.cash < cost) {
      sfx.warn();
      toast(`研发预算不足（需 ¥${cost.toLocaleString()}，可先接下方外包委托回血！）`);
      return;
    }

    st.cash -= cost;
    const lead = st.staff.find((s) => s.id === leadId) || getHiredStaff()[0];
    const af = DATA.getAffinity(gid, tid);
    const gLv = (st.genreLevels[gid] ? st.genreLevels[gid].lv : 1);
    const deluxeBoost = pol === 'deluxe' ? 1.28 : 1.0;
    const sequelBoost = (st.sequelSeed && st.sequelSeed.genreId === gid) ? 14 : 0;

    st.activeJob = {
      kind: 'game',
      title,
      consoleId: cid,
      genreId: gid,
      themeId: tid,
      policy: pol,
      leadId: lead ? lead.id : '',
      prog: 0,
      phase: 1, // 1:企划, 2:美术, 3:音乐, 4:消Bug压盘
      fun: Math.round(12 + gLv * 4 + sequelBoost + (lead ? lead.scen * 0.16 : 5)),
      cre: Math.round(10 + gLv * 3 + sequelBoost + (lead ? lead.code * 0.14 : 4)),
      gfx: Math.round(10 + gLv * 3 + (lead ? lead.art * 0.15 : 4)),
      snd: Math.round(10 + gLv * 3 + (lead ? lead.snd * 0.15 : 4)),
      bugs: 0,
      mult: af.mult * deluxeBoost
    };
    st.sequelSeed = null;

    sfx.pop();
    pushNews(`🚀 新作《${title}》正式立项！主创监督【${lead ? lead.name : '团队'}】带领全员投入第一阶段企划！`);
    toast(`已启动《${title}》四阶段开发！`);
    syncAllUI();
    saveState();
  }

  function startContract(contractId) {
    if (st.activeJob) {
      sfx.warn();
      toast('请先完成当前手头的项目！');
      return;
    }
    const ct = DATA.CONTRACTS.find((c) => c.id === contractId);
    if (!ct) return;
    st.activeJob = {
      kind: 'contract',
      id: ct.id,
      title: ct.name,
      rewardCash: ct.rewardCash,
      rewardRes: ct.rewardRes,
      workNeed: ct.workNeed,
      workDone: 0,
      prog: 0
    };
    sfx.pop();
    toast(`已承接委托：【${ct.name}】`);
    syncAllUI();
    saveState();
  }

  function triggerDevHype() {
    if (!st.activeJob || st.activeJob.kind !== 'game') return;
    if (st.res < 8) {
      sfx.warn();
      toast('发动全员灵感爆气需要 💡8 点研究资料！');
      return;
    }
    st.res -= 8;
    rt.hypeTimer = 14;
    document.getElementById('viewport-frame').classList.add('is-hype');
    st.activeJob.fun += 14;
    st.activeJob.cre += 14;
    st.activeJob.gfx += 12;
    st.activeJob.snd += 12;

    rt.actors.forEach((ac) => {
      ac.emote = '🔥爆气!';
      ac.emoteTimer = 3.0;
      if (dio) dio.spawnDevOrb(ac.x, ac.z, '#ffca38', false);
    });
    sfx.fanfare();
    toast('🔥 全员灵感爆气！四维品质瞬间飙升，产出速度翻倍！');
    syncMonitorFast();
  }

  function shipFinishedGame() {
    const job = st.activeJob;
    if (!job || job.kind !== 'game') return;
    st.activeJob = null;

    const con = DATA.CONSOLES.find((c) => c.id === job.consoleId) || DATA.CONSOLES[0];
    const gen = DATA.GENRES.find((g) => g.id === job.genreId) || DATA.GENRES[0];
    const thm = DATA.THEMES.find((t) => t.id === job.themeId) || DATA.THEMES[0];
    const af = DATA.getAffinity(job.genreId, job.themeId);

    const comboKey = `${job.genreId}_${job.themeId}`;
    st.discoveredCombos[comboKey] = {
      genreName: gen.name,
      themeName: thm.name,
      rank: af.rank,
      tag: af.tag
    };

    // Level up genre mastery!
    const gEntry = st.genreLevels[job.genreId];
    if (gEntry) {
      gEntry.count += 1;
      if (gEntry.count % 2 === 0 && gEntry.lv < 5) {
        gEntry.lv += 1;
        pushNews(`📈 团队深耕【${gen.name}】领域，类型熟练度升至 Lv.${gEntry.lv}！`);
      }
    }

    // Bug-free clean master bonus!
    if (job.bugs === 0) {
      st.res += 6;
    }

    const bugPenalty = Math.min(4, Math.floor(job.bugs / 5));
    const qualitySum = job.fun * 1.15 + job.cre * 1.1 + job.gfx + job.snd;
    const rawTen = 4.6 + (qualitySum / 92) * af.mult;

    const c1 = Math.max(3, Math.min(10, Math.round(rawTen - 0.3) - bugPenalty));
    const c2 = Math.max(3, Math.min(10, Math.round(rawTen + (job.gfx > 75 ? 0.6 : 0)) - bugPenalty));
    const c3 = Math.max(3, Math.min(10, Math.round(rawTen + (job.fun > 80 ? 0.5 : -0.2)) - bugPenalty));
    const c4 = Math.max(4, Math.min(10, Math.round(rawTen + (af.tag === 'amazing' ? 0.8 : 0)) - bugPenalty));
    const totalScore = c1 + c2 + c3 + c4;

    const isPlatinum = totalScore >= 36;
    const isHall = totalScore >= 32;
    if (isHall) st.trophies += 1;

    // Calculate 12-week sales potential
    const fanFactor = 1 + Math.sqrt(st.fans) * 0.09;
    const shareFactor = con.share / 22;
    const scoreFactor = Math.pow(totalScore / 18, 2.15);
    const totalUnitsEst = Math.round(14500 * fanFactor * shareFactor * scoreFactor * af.salesMult * thm.pop);

    const workRecord = {
      id: `wk_${Date.now()}`,
      title: job.title,
      consoleName: con.name,
      genreId: job.genreId,
      themeId: job.themeId,
      genreName: gen.name,
      themeName: thm.name,
      score: totalScore,
      isHall,
      isPlatinum,
      soldUnits: 0,
      revenue: 0,
      seqNum: 1
    };
    st.works.unshift(workRecord);
    if (st.works.length > 14) st.works.pop();

    st.activeSales = {
      workId: workRecord.id,
      title: job.title,
      unitProfit: con.unitProfit,
      weekIdx: 0,
      totalWeeks: 10,
      targetUnits: totalUnitsEst,
      soldSoFar: 0
    };

    const sealText = isPlatinum
      ? '👑 荣获【白金殿堂神作】桂冠！（解锁续作开发权）'
      : isHall
        ? '🏆 荣登【黄金殿堂作品】！（解锁续作开发权）'
        : (job.bugs > 4 ? `⚠️ 残留 ${job.bugs} 个 Bug 影响了媒体口碑` : '○ 顺利压盘上市，首周卡带火热出货中！');

    pushNews(`💿 《${job.title}》媒体评鉴 ${totalScore}/40 分（${af.rank}），全国游戏店正式上架！`);

    openDialog(
      `《${job.title}》周刊评分审查会`,
      `${con.name} · ${gen.name} × ${thm.name}（${af.rank}）`,
      [
        ['硬核周刊', c1],
        ['美学评论', c2],
        ['玩家代表', c3],
        ['殿堂主编', c4]
      ],
      `媒体总评 ${totalScore} / 40 分！${sealText}${job.bugs === 0 ? '（零 Bug 完美压盘额外奖励 💡+6！）' : ''}`
    );

    if (isHall && dio) rebuild3DOfficeAndActors();
    syncAllUI();
    saveState();
  }

  function openDialog(title, sub, criticPairs, summary) {
    sfx.fanfare();
    document.getElementById('dlg-title').textContent = title;
    document.getElementById('dlg-sub').textContent = sub;
    const grid = document.getElementById('dlg-critics');
    grid.textContent = '';
    criticPairs.forEach(([lbl, val]) => {
      const box = document.createElement('div');
      box.className = 'critic-card';
      const s1 = document.createElement('span');
      s1.textContent = lbl;
      const s2 = document.createElement('strong');
      s2.textContent = String(val);
      box.appendChild(s1);
      box.appendChild(s2);
      grid.appendChild(box);
    });
    document.getElementById('dlg-summary').textContent = summary;
    const dlg = document.getElementById('review-dialog');
    if (typeof dlg.showModal === 'function' && !dlg.open) dlg.showModal();
  }

  /* ==========================================================================
     STAFF HIRING, TRAINING & 8-CLASS JOB PROMOTION (INCL. HARDWARE ENGINEER)
     ========================================================================== */
  function trainStaff(staffId) {
    const emp = st.staff.find((s) => s.id === staffId);
    const trId = document.getElementById('training-sel').value || 'tr_code';
    const tr = DATA.TRAININGS.find((t) => t.id === trId) || DATA.TRAININGS[0];
    if (!emp || !tr) return;

    if (st.cash < tr.costCash || st.res < tr.costRes) {
      sfx.warn();
      toast(`特训资源不足（需 ¥${tr.costCash.toLocaleString()} 与 💡${tr.costRes}）`);
      return;
    }
    st.cash -= tr.costCash;
    st.res -= tr.costRes;
    emp.code += tr.gain[0];
    emp.scen += tr.gain[1];
    emp.art += tr.gain[2];
    emp.snd += tr.gain[3];
    if (emp.lv < 5) emp.lv += 1;

    const ac = rt.actors.find((a) => a.staffId === emp.id);
    if (ac) {
      ac.emote = `Lv.${emp.lv} 成长!`;
      ac.emoteTimer = 2.2;
    }
    sfx.cash();
    toast(`${emp.name} 完成【${tr.name}】，升至 Lv.${emp.lv}！`);
    syncAllUI();
    saveState();
  }

  function promoteStaffJob(staffId) {
    const emp = st.staff.find((s) => s.id === staffId);
    if (!emp) return;

    // Determine best available promotion target!
    let nextJobId = 'director';
    if (emp.job === 'director' && emp.lv >= 3 && st.res >= 15) nextJobId = 'hardware';
    else if (emp.job === 'hardware' && emp.lv >= 4) nextJobId = 'producer';
    else if (emp.lv >= 3 && st.res >= 15 && !getHiredStaff().some((s) => s.job === 'hardware')) nextJobId = 'hardware';
    else if (emp.lv >= 4) nextJobId = 'producer';

    const jb = DATA.JOBS.find((j) => j.id === nextJobId);
    if (!jb) return;
    if (emp.lv < (jb.minLv || 3)) {
      sfx.warn();
      toast(`转职【${jb.name}】需员工达到 Lv.${jb.minLv || 3}（先做几次特训即可升级！）`);
      return;
    }
    const resCost = jb.reqRes || 6;
    if (st.cash < jb.cost || st.res < resCost) {
      sfx.warn();
      toast(`转职【${jb.name}】需 ¥${jb.cost.toLocaleString()} 与 💡${resCost}`);
      return;
    }

    st.cash -= jb.cost;
    st.res -= resCost;
    emp.job = jb.id;
    emp.code += 12;
    emp.scen += 10;
    emp.art += 10;
    emp.snd += 10;

    sfx.fanfare();
    pushNews(`🎖️ 【${emp.name}】成功转职为【${jb.name}】！${jb.id === 'hardware' ? '现可前往「主机自研」研发本社殿堂主机！' : ''}`);
    toast(`转职成功：${emp.name} -> ${jb.name}！`);
    syncAllUI();
    saveState();
  }

  function hireCandidate(staffId) {
    const emp = st.staff.find((s) => s.id === staffId);
    if (!emp || emp.hired) return;
    if (getHiredStaff().length >= getMaxSeats()) {
      sfx.warn();
      toast('当前办公室工位已满！请前往「工作室」扩建 3D 办公楼解锁更多工位');
      return;
    }
    if (st.cash < emp.hireCost) {
      sfx.warn();
      toast(`签约金不足（需 ¥${emp.hireCost.toLocaleString()}）`);
      return;
    }
    st.cash -= emp.hireCost;
    emp.hired = true;
    emp.stam = emp.maxStam;
    sfx.fanfare();
    pushNews(`🤝 业界名将【${emp.name}】正式签约加入本工作室！`);
    toast(`成功聘任【${emp.name}】入驻 3D 工位！`);
    rebuild3DOfficeAndActors();
    syncAllUI();
    saveState();
  }

  /* ==========================================================================
     CONSOLE LICENSING, CUSTOM HARDWARE R&D, EXPO & OFFICE UPGRADES
     ========================================================================== */
  function buyConsoleLicense(consoleId) {
    const con = DATA.CONSOLES.find((c) => c.id === consoleId);
    if (!con || st.licensedConsoles.includes(consoleId)) return;

    if (con.isCustom) {
      const hasHw = getHiredStaff().some((s) => s.job === 'hardware' || s.job === 'mascot');
      if (!hasHw) {
        sfx.warn();
        toast('自研主机需要团队至少有 1 名【★ 硬件工程师】（在团队培养将 Lv.3 成员转职即可！）');
        return;
      }
      if (st.cash < con.licenseCost || st.res < con.reqRes) {
        sfx.warn();
        toast(`研发自研主机需资金 ¥${con.licenseCost.toLocaleString()} 与研究点 💡${con.reqRes}`);
        return;
      }
      st.cash -= con.licenseCost;
      st.res -= con.reqRes;
      st.licensedConsoles.push('custom');
      st.fans += 1200;
      sfx.fanfare();
      pushNews('👑 震撼业界！本社自主研发的【幻影自研殿堂主机】全球首发，斩获 78% 统治级市占率！');
      openDialog(
        '👑 幻影自研殿堂主机 · 全球发布会',
        '本社硬件工程师团队倾力打造 · 零平台抽成',
        [['硬件性能', 10], ['工业美学', 10], ['生态市占', 10], ['媒体期待', 10]],
        '自研主机正式量产上市！市占率高达 78%，全社粉丝暴涨 +1,200，现可在「开发企划」选择自研主机独占大作！'
      );
      syncAllUI();
      saveState();
      return;
    }

    if (st.cash < con.licenseCost) {
      sfx.warn();
      toast(`授权资金不足（需 ¥${con.licenseCost.toLocaleString()}）`);
      return;
    }
    st.cash -= con.licenseCost;
    st.licensedConsoles.push(con.id);
    sfx.cash();
    pushNews(`📜 成功取得【${con.name}】官方开发机授权（市占率 ${con.share}%）！`);
    toast(`已取得【${con.name}】开发授权！`);
    syncAllUI();
    saveState();
  }

  function attendGamedexExpo(tier) {
    const specs = {
      small: { name: '标准独立展位', cost: 6500, fans: 180, res: 6 },
      large: { name: '巨型实机试玩展台', cost: 18000, fans: 540, res: 14 },
      flagship: { name: '全息偶像旗舰特装馆', cost: 42000, fans: 1450, res: 30 }
    };
    const sp = specs[tier];
    if (!sp) return;
    if (st.cash < sp.cost) {
      sfx.warn();
      toast(`参展经费不足（需 ¥${sp.cost.toLocaleString()}）`);
      return;
    }
    st.cash -= sp.cost;
    st.fans += sp.fans;
    st.res += sp.res;
    sfx.fanfare();
    pushNews(`🎪 本社亮相 Gamedex 全球游戏展（${sp.name}），狂揽死忠粉丝 +${sp.fans} 人！`);
    toast(`Gamedex 参展大获成功！粉丝 +${sp.fans}，研究点 💡+${sp.res}`);
    syncAllUI();
    saveState();
  }

  function upgradeOfficeTier() {
    const nextTier = DATA.OFFICE_TIERS.find((t) => t.lv === st.officeLv + 1);
    if (!nextTier) return;
    if (st.cash < nextTier.upgradeCost) {
      sfx.warn();
      toast(`搬迁扩建资金不足（需 ¥${nextTier.upgradeCost.toLocaleString()}）`);
      return;
    }
    st.cash -= nextTier.upgradeCost;
    st.officeLv = nextTier.lv;
    sfx.fanfare();
    pushNews(`🏢 乔迁之喜！工作室正式入驻【${nextTier.name}】，开放 ${nextTier.maxSeats} 个 3D 研发工位！`);
    toast(`已扩建至【${nextTier.name}】！`);
    rebuild3DOfficeAndActors();
    syncAllUI();
    saveState();
  }

  function unlockStudioProp(propId) {
    const pr = DATA.STUDIO_PROPS.find((p) => p.id === propId);
    if (!pr || st.unlockedProps.includes(propId)) return;
    if (st.cash < pr.cost) {
      sfx.warn();
      toast(`添置设施资金不足（需 ¥${pr.cost.toLocaleString()}）`);
      return;
    }
    st.cash -= pr.cost;
    st.unlockedProps.push(propId);
    sfx.cash();
    toast(`已在 3D 工作室添置【${pr.name}】！`);
    rebuild3DOfficeAndActors();
    syncAllUI();
    saveState();
  }

  /* ==========================================================================
     REAL-TIME SIMULATION STEP (4-PHASE DEV, STAMINA WALK CYCLES & BOX OFFICE)
     ========================================================================== */
  function stepSimulation(rawDt) {
    const animDt = prefersReducedMotion.matches ? 0 : rawDt;
    rt.actors.forEach((ac) => { if (ac.rig && ac.rig.mixer) ac.rig.mixer.update(animDt); });

    for (let i = rt.floaters.length - 1; i >= 0; i--) {
      rt.floaters[i].y += 0.42 * rawDt;
      rt.floaters[i].life -= rawDt;
      if (rt.floaters[i].life <= 0) rt.floaters.splice(i, 1);
    }

    if (st.speed === 0) return;
    const dt = rawDt * st.speed;

    if (rt.hypeTimer > 0) {
      rt.hypeTimer = Math.max(0, rt.hypeTimer - dt);
      if (rt.hypeTimer === 0) {
        document.getElementById('viewport-frame').classList.remove('is-hype');
      }
    }

    // Calendar & Weekly Sales Chart Tick (1 week = ~4.8s at 1x)
    st.weekAcc += dt;
    if (st.weekAcc >= 4.8) {
      st.weekAcc -= 4.8;
      advanceOneWeek();
    }

    // Physical 3D Developer Work & Break Lounge Walk Loop!
    const stamRecMult = (hasProp('up_vending') ? 1.25 : 1) * (hasProp('up_sofa') ? 1.3 : 1);

    rt.actors.forEach((ac, idx) => {
      const emp = st.staff.find((s) => s.id === ac.staffId);
      if (!emp) return;

      if (ac.emoteTimer > 0) {
        ac.emoteTimer = Math.max(0, ac.emoteTimer - dt);
        if (ac.emoteTimer === 0) ac.emote = null;
      }

      const seat = dio ? dio.seatCoords[ac.seatIdx] : { x: 0, z: 0, rot: 0 };
      const lounge = dio ? dio.loungeCoords[idx % dio.loungeCoords.length] : { x: 2, z: 0 };

      if (ac.state === 'desk') {
        if (st.activeJob) {
          emp.stam = Math.max(0, emp.stam - dt * 4.5);
          if (emp.stam <= 16) {
            ac.state = 'to_break';
            ac.targetX = lounge.x;
            ac.targetZ = lounge.z;
            ac.emote = '☕ 去休息';
            ac.emoteTimer = 1.5;
            return;
          }

          ac.workCooldown -= dt * (rt.hypeTimer > 0 ? 1.85 : 1.0);
          if (ac.workCooldown <= 0) {
            ac.workCooldown = 1.05 + Math.random() * 0.55;
            performDeveloperTick(emp, ac);
          }
        } else {
          emp.stam = Math.min(emp.maxStam, emp.stam + dt * 9 * stamRecMult);
          if (ac.rig) ac.rig.play('idle');
        }
      } else if (ac.state === 'to_break' || ac.state === 'to_desk') {
        const dx = ac.targetX - ac.x;
        const dz = ac.targetZ - ac.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.1) {
          const spd = 2.1;
          ac.x += (dx / dist) * spd * dt;
          ac.z += (dz / dist) * spd * dt;
          if (ac.rig) {
            ac.rig.root.position.set(ac.x, 0.06, ac.z);
            ac.rig.root.rotation.y = Math.atan2(dx, dz);
            ac.rig.play('walk');
          }
        } else if (ac.state === 'to_break') {
          ac.state = 'resting';
          if (ac.rig) ac.rig.play('emote-yes');
        } else {
          ac.state = 'desk';
          if (ac.rig) {
            ac.rig.root.position.set(seat.x, 0.06, seat.z + 0.24);
            ac.rig.root.rotation.y = Math.PI + seat.rot;
            ac.rig.play('interact-right');
          }
        }
      } else if (ac.state === 'resting') {
        emp.stam = Math.min(emp.maxStam, emp.stam + dt * 26 * stamRecMult);
        if (emp.stam >= emp.maxStam * 0.92) {
          ac.state = 'to_desk';
          ac.targetX = seat.x;
          ac.targetZ = seat.z + 0.24;
          ac.emote = '⚡ 满状态!';
          ac.emoteTimer = 1.4;
        }
      }
    });
  }

  function performDeveloperTick(emp, ac) {
    const job = st.activeJob;
    if (!job) return;
    if (ac.rig) ac.rig.play('interact-right');

    if (job.kind === 'contract') {
      const pwr = (emp.code + emp.scen + emp.art) / 28;
      job.workDone += pwr;
      job.prog = Math.min(100, (job.workDone / job.workNeed) * 100);
      if (dio) dio.spawnDevOrb(ac.x, ac.z, '#2f96e8', false);
      if (job.prog >= 100) {
        st.cash += job.rewardCash;
        st.res += job.rewardRes;
        const doneTitle = job.title;
        st.activeJob = null;
        sfx.cash();
        pushNews(`💼 圆满交付委托【${doneTitle}】，入账 ¥${job.rewardCash.toLocaleString()} 与研究点 💡+${job.rewardRes}！`);
        toast(`委托完成！+¥${job.rewardCash.toLocaleString()} · 💡+${job.rewardRes}`);
        syncAllUI();
        saveState();
      }
      return;
    }

    // Active 4-Phase Game Development!
    const rushMult = job.policy === 'rush' ? 1.4 : 1.0;
    const isLead = emp.id === job.leadId ? 1.28 : 1.0;

    if (job.prog < 100) {
      job.prog = Math.min(100, job.prog + (2.7 + emp.code / 38) * rushMult);
      const prevPhase = job.phase;
      job.phase = job.prog < 25 ? 1 : (job.prog < 55 ? 2 : (job.prog < 82 ? 3 : 4));

      // Phase Milestone Boost!
      if (job.phase !== prevPhase) {
        const lead = st.staff.find((s) => s.id === job.leadId) || emp;
        if (job.phase === 2) {
          const boost = Math.round(lead.art * 0.22 * job.mult);
          job.gfx += boost;
          addFloater(0, 0, `美术阶段启动! 画面+${boost}`, '#e5f7e0', '#195e17');
        } else if (job.phase === 3) {
          const boost = Math.round(lead.snd * 0.22 * job.mult);
          job.snd += boost;
          addFloater(0, 0, `配乐阶段启动! 音乐+${boost}`, '#f3e8ff', '#5f3dc4');
        } else if (job.phase === 4) {
          addFloater(0, 0, '进入最终消 Bug 压盘阶段!', '#ffe8e5', '#c92a2a');
        }
      }

      // Generate phase-weighted stat orb or bug!
      const arcadeMult = hasProp('up_arcade') ? 1.18 : 1.0;
      const trophyMult = hasProp('up_trophy') ? 1.22 : 1.0;
      const roll = Math.random();

      if (roll < 0.17 * (job.policy === 'rush' ? 1.45 : 1.0)) {
        job.bugs += 1;
        if (dio) dio.spawnDevOrb(ac.x, ac.z, '#ef5744', true);
      } else if (job.phase === 1 || roll < 0.42) {
        const g = Math.max(2, Math.round((emp.scen / 16) * job.mult * isLead * arcadeMult * trophyMult));
        job.fun += g;
        job.cre += Math.max(1, Math.round((emp.code / 22) * job.mult));
        if (dio) dio.spawnDevOrb(ac.x, ac.z, '#2f96e8', false);
        addFloater(ac.x, ac.z, `趣味+${g}`, '#e7f5ff', '#1864ab');
      } else if (job.phase === 2) {
        const g = Math.max(2, Math.round((emp.art / 15) * job.mult * isLead * trophyMult));
        job.gfx += g;
        if (dio) dio.spawnDevOrb(ac.x, ac.z, '#45bf43', false);
        addFloater(ac.x, ac.z, `画面+${g}`, '#ebfbee', '#2b8a3e');
      } else {
        const g = Math.max(2, Math.round((emp.snd / 15) * job.mult * isLead * trophyMult));
        job.snd += g;
        if (dio) dio.spawnDevOrb(ac.x, ac.z, '#8c5ce6', false);
        addFloater(ac.x, ac.z, `音乐+${g}`, '#f3f0ff', '#5f3dc4');
      }
      sfx.pop();
    } else if (job.bugs > 0) {
      // Phase 4 Post-100% Bug Squashing -> Converts Bugs into Research Data!
      const fixCount = Math.max(1, Math.round(emp.code / 34));
      job.bugs = Math.max(0, job.bugs - fixCount);
      if (Math.random() < (hasProp('up_books') ? 0.78 : 0.5)) {
        st.res += 1;
      }
      sfx.bugFix();
      addFloater(ac.x, ac.z, `消Bug -${fixCount} · 💡+1`, '#fff3bf', '#8a4600');
      if (job.bugs === 0) {
        shipFinishedGame();
      }
    } else {
      shipFinishedGame();
    }
  }

  function advanceOneWeek() {
    st.week += 1;
    if (hasProp('up_claw')) st.fans += 4;

    // Weekly Active Box-Office Sales Curve!
    if (st.activeSales) {
      const sl = st.activeSales;
      const weights = [0.26, 0.2, 0.15, 0.11, 0.08, 0.06, 0.05, 0.04, 0.03, 0.02];
      const w = weights[sl.weekIdx] || 0.02;
      const weekUnits = Math.max(120, Math.round(sl.targetUnits * w * (0.94 + Math.random() * 0.12)));
      const weekRev = Math.round((weekUnits / 100) * sl.unitProfit);

      sl.soldSoFar += weekUnits;
      sl.weekIdx += 1;
      st.cash += weekRev;
      st.fans += Math.max(3, Math.round(weekUnits / 3200));

      const wk = st.works.find((x) => x.id === sl.workId);
      if (wk) {
        wk.soldUnits = sl.soldSoFar;
        wk.revenue += weekRev;
      }

      addFloater(0.95, -0.35, `热销 +¥${weekRev.toLocaleString()}`, '#fff3bf', '#8a4600');
      sfx.cash();

      if (sl.weekIdx >= sl.totalWeeks) {
        pushNews(`📦 《${sl.title}》首轮出货收官，累计狂销 ${sl.soldSoFar.toLocaleString()} 套！`);
        st.activeSales = null;
      }
    }

    if (st.week > 4) {
      st.week = 1;
      st.month += 1;

      // Monthly Modest Staff Payroll (never causes soft-lock: capped cleanly)
      const payroll = getHiredStaff().reduce((s, e) => {
        const jb = DATA.JOBS.find((j) => j.id === e.job);
        return s + Math.round((jb ? jb.salary : 900) * 0.45);
      }, 0);
      st.cash = Math.max(0, st.cash - payroll);

      if (st.month > 12) {
        st.month = 1;
        st.year += 1;
        runYearEndAwards();
      }
    }
    saveState();
  }

  function runYearEndAwards() {
    const yearBest = st.works[0];
    if (yearBest && yearBest.score >= 34) {
      const prize = yearBest.score >= 36 ? 45000 : 22000;
      st.cash += prize;
      st.fans += 350;
      st.trophies += 1;
      pushNews(`🏆 年末游戏大赏：《${yearBest.title}》斩获年度大奖，赢得奖金 ¥${prize.toLocaleString()}！`);
      toast(`🏆 荣获第 ${st.year - 1} 年度游戏大赏！奖金 +¥${prize.toLocaleString()}`);
    } else {
      pushNews(`🎆 迈入第 ${st.year} 年！新世代主机与更高人气题材正等待工作室挑战！`);
    }
  }

  /* ==========================================================================
     UI RENDERING & EVENT BINDING
     ========================================================================== */
  function syncMonitorFast() {
    document.getElementById('hud-date').textContent = `${st.year}年 ${st.month}月 ${st.week}周`;
    document.getElementById('hud-cash').textContent = `¥${Math.floor(st.cash).toLocaleString()}`;
    document.getElementById('hud-res').textContent = `💡${Math.floor(st.res)}`;
    document.getElementById('hud-fans').textContent = `${st.fans.toLocaleString()}`;
    document.getElementById('hud-trophies').textContent = `🏆${st.trophies}`;

    const job = st.activeJob;
    const mTitle = document.getElementById('monitor-title');
    const mPhase = document.getElementById('monitor-phase-tag');
    const mBar = document.getElementById('monitor-prog-bar');
    const mAct = document.getElementById('monitor-actions');
    mAct.textContent = '';

    if (!job) {
      mTitle.textContent = '工作室待命中：可在右侧「开发企划」立项新作或承接高薪外包';
      mPhase.textContent = '空闲休整中';
      mBar.style.width = '0%';
      ['m-fun', 'm-cre', 'm-gfx', 'm-snd', 'm-bug'].forEach((id) => {
        document.getElementById(id).textContent = '0';
      });

      const qBtn = document.createElement('button');
      qBtn.type = 'button';
      qBtn.className = 's-btn s-btn-green';
      qBtn.textContent = '💼 一键接外包赚周转金';
      qBtn.addEventListener('click', () => startContract(st.officeLv >= 2 ? 'ct3' : 'ct2'));
      mAct.appendChild(qBtn);
    } else if (job.kind === 'contract') {
      mTitle.textContent = `外包委托进行中：【${job.title}】`;
      mPhase.textContent = `进度 ${Math.floor(job.prog)}% · 报酬 ¥${job.rewardCash.toLocaleString()}`;
      mBar.style.width = `${Math.min(100, job.prog)}%`;
    } else {
      const phaseNames = ['', '阶段1/4 · 企划剧本', '阶段2/4 · 美术原画', '阶段3/4 · 作曲配乐', '阶段4/4 · 消Bug压盘'];
      mTitle.textContent = `研发中：《${job.title}》`;
      mPhase.textContent = job.prog >= 100 && job.bugs > 0
        ? `除错冲刺中 (剩余 ${job.bugs} Bug)`
        : `${phaseNames[job.phase]} (${Math.floor(job.prog)}%)`;
      mBar.style.width = `${Math.min(100, job.prog)}%`;

      document.getElementById('m-fun').textContent = String(job.fun);
      document.getElementById('m-cre').textContent = String(job.cre);
      document.getElementById('m-gfx').textContent = String(job.gfx);
      document.getElementById('m-snd').textContent = String(job.snd);
      document.getElementById('m-bug').textContent = String(job.bugs);

      const hypeBtn = document.createElement('button');
      hypeBtn.type = 'button';
      hypeBtn.className = 's-btn s-btn-coral';
      hypeBtn.textContent = '🔥 灵感爆气 (💡8)';
      hypeBtn.addEventListener('click', triggerDevHype);
      mAct.appendChild(hypeBtn);

      if (job.prog >= 100) {
        const shipBtn = document.createElement('button');
        shipBtn.type = 'button';
        shipBtn.className = 's-btn s-btn-gold';
        shipBtn.textContent = job.bugs > 0 ? `带Bug强行发售 (${job.bugs})` : '🚀 零Bug完美发售!';
        shipBtn.addEventListener('click', shipFinishedGame);
        mAct.appendChild(shipBtn);
      }
    }

    const sb = document.getElementById('sales-banner');
    if (st.activeSales) {
      sb.hidden = false;
      const sl = st.activeSales;
      document.getElementById('sales-title').textContent = `💿 《${sl.title}》热销榜第 ${sl.weekIdx + 1}/${sl.totalWeeks} 周`;
      document.getElementById('sales-sub').textContent = `累计销量 ${sl.soldSoFar.toLocaleString()} 套`;
      document.getElementById('sales-rank').textContent = sl.soldSoFar > 50000 ? '🔥 销量榜 #1' : '📈 热卖上榜';
    } else {
      sb.hidden = true;
    }
  }

  function syncAllUI() {
    syncMonitorFast();

    // News Ticker
    const nGrid = document.getElementById('news-ticker-grid');
    nGrid.textContent = '';
    st.news.slice(0, 3).forEach((n) => {
      const d = document.createElement('div');
      d.className = 'news-item';
      d.textContent = n;
      nGrid.appendChild(d);
    });

    // TAB 1: Proposal Selectors & Contracts
    const cSel = document.getElementById('dev-console-sel');
    const prevC = cSel.value;
    cSel.textContent = '';
    DATA.CONSOLES.filter((c) => st.licensedConsoles.includes(c.id)).forEach((c) => {
      const o = document.createElement('option');
      o.value = c.id;
      o.textContent = `${c.name} (市占${c.share}%)`;
      cSel.appendChild(o);
    });
    if (prevC && st.licensedConsoles.includes(prevC)) cSel.value = prevC;

    const gSel = document.getElementById('dev-genre-sel');
    const prevG = gSel.value;
    gSel.textContent = '';
    DATA.GENRES.forEach((g) => {
      const lv = st.genreLevels[g.id] ? st.genreLevels[g.id].lv : 1;
      const o = document.createElement('option');
      o.value = g.id;
      o.textContent = `${g.name} Lv.${lv}`;
      gSel.appendChild(o);
    });
    if (prevG) gSel.value = prevG;

    const tSel = document.getElementById('dev-theme-sel');
    if (!tSel.options.length) {
      DATA.THEMES.forEach((t) => {
        const o = document.createElement('option');
        o.value = t.id;
        o.textContent = t.name;
        tSel.appendChild(o);
      });
    }

    const lSel = document.getElementById('dev-lead-sel');
    const prevL = lSel.value;
    lSel.textContent = '';
    getHiredStaff().forEach((emp) => {
      const jb = DATA.JOBS.find((j) => j.id === emp.job);
      const o = document.createElement('option');
      o.value = emp.id;
      o.textContent = `${emp.name} (${jb ? jb.name : ''} · 剧${emp.scen}/美${emp.art}/音${emp.snd})`;
      lSel.appendChild(o);
    });
    if (prevL && getHiredStaff().some((s) => s.id === prevL)) lSel.value = prevL;

    updateProposalPreview();
    const startBtn = document.getElementById('start-game-btn');
    startBtn.disabled = Boolean(st.activeJob);
    startBtn.textContent = st.activeJob ? '⏳ 当前项目全力研发中...' : '🚀 正式立项启动四阶段研发';

    const ctList = document.getElementById('contract-list');
    ctList.textContent = '';
    DATA.CONTRACTS.forEach((ct) => {
      const row = document.createElement('div');
      row.className = 's-row';
      const info = document.createElement('div');
      info.className = 's-row-info';
      const s1 = document.createElement('strong');
      s1.textContent = ct.name;
      const s2 = document.createElement('span');
      s2.textContent = `报酬 ¥${ct.rewardCash.toLocaleString()} · 💡+${ct.rewardRes} · 工作量 ${ct.workNeed}`;
      info.appendChild(s1);
      info.appendChild(s2);

      const b = document.createElement('button');
      b.type = 'button';
      b.className = 's-btn';
      b.disabled = Boolean(st.activeJob);
      b.textContent = '承接';
      b.addEventListener('click', () => startContract(ct.id));
      row.appendChild(info);
      row.appendChild(b);
      ctList.appendChild(row);
    });

    // TAB 2: Staff Roster, Training & Recruiting
    const hired = getHiredStaff();
    document.getElementById('staff-cap-label').textContent = `在职 ${hired.length} / ${getMaxSeats()} 工位`;
    const trSel = document.getElementById('training-sel');
    if (!trSel.options.length) {
      DATA.TRAININGS.forEach((tr) => {
        const o = document.createElement('option');
        o.value = tr.id;
        o.textContent = `${tr.name} (¥${tr.costCash.toLocaleString()} · 💡${tr.costRes}) — ${tr.desc}`;
        trSel.appendChild(o);
      });
    }

    const hList = document.getElementById('hired-staff-list');
    hList.textContent = '';
    hired.forEach((emp) => {
      const jb = DATA.JOBS.find((j) => j.id === emp.job);
      const row = document.createElement('div');
      row.className = `s-row${emp.job === 'hardware' || emp.job === 'mascot' ? ' is-gold' : ''}`;

      const info = document.createElement('div');
      info.className = 's-row-info';
      const nm = document.createElement('strong');
      nm.textContent = `${emp.name} · ${jb ? jb.name : ''} Lv.${emp.lv}`;

      const stLine = document.createElement('div');
      stLine.className = 'staff-stats-line';
      [
        ['编', emp.code, 'st-c'],
        ['剧', emp.scen, 'st-s'],
        ['美', emp.art, 'st-a'],
        ['音', emp.snd, 'st-m']
      ].forEach(([k, v, cls]) => {
        const sp = document.createElement('span');
        sp.className = cls;
        sp.textContent = `${k}${v}`;
        stLine.appendChild(sp);
      });

      const stamWrap = document.createElement('div');
      stamWrap.className = 'stam-bar';
      const stamFill = document.createElement('div');
      stamFill.className = 'stam-fill';
      stamFill.style.width = `${Math.round((emp.stam / emp.maxStam) * 100)}%`;
      stamWrap.appendChild(stamFill);

      info.appendChild(nm);
      info.appendChild(stLine);
      info.appendChild(stamWrap);

      const actBox = document.createElement('div');
      actBox.style.display = 'flex';
      actBox.style.gap = '0.3rem';

      const bTr = document.createElement('button');
      bTr.type = 'button';
      bTr.className = 's-btn s-btn-gold';
      bTr.textContent = '特训';
      bTr.addEventListener('click', () => trainStaff(emp.id));
      actBox.appendChild(bTr);

      if (emp.job !== 'mascot') {
        const bPr = document.createElement('button');
        bPr.type = 'button';
        bPr.className = 's-btn';
        bPr.textContent = '转职';
        bPr.addEventListener('click', () => promoteStaffJob(emp.id));
        actBox.appendChild(bPr);
      }

      row.appendChild(info);
      row.appendChild(actBox);
      hList.appendChild(row);
    });

    const rList = document.getElementById('recruit-list');
    rList.textContent = '';
    st.staff.filter((s) => !s.hired).forEach((cand) => {
      const jb = DATA.JOBS.find((j) => j.id === cand.job);
      const row = document.createElement('div');
      row.className = 's-row';
      const info = document.createElement('div');
      info.className = 's-row-info';
      const s1 = document.createElement('strong');
      s1.textContent = `${cand.name} [${jb ? jb.name : ''} Lv.${cand.lv}]`;
      const s2 = document.createElement('span');
      s2.textContent = `编${cand.code} / 剧${cand.scen} / 美${cand.art} / 音${cand.snd} · 签约金 ¥${cand.hireCost.toLocaleString()}`;
      info.appendChild(s1);
      info.appendChild(s2);

      const b = document.createElement('button');
      b.type = 'button';
      b.className = 's-btn s-btn-gold';
      b.textContent = `聘任`;
      b.addEventListener('click', () => hireCandidate(cand.id));
      row.appendChild(info);
      row.appendChild(b);
      rList.appendChild(row);
    });

    // TAB 3: Custom Console & Commercial Console Licenses
    const custBox = document.getElementById('custom-console-box');
    custBox.textContent = '';
    const customCon = DATA.CONSOLES.find((c) => c.isCustom);
    const hasCustom = st.licensedConsoles.includes('custom');
    const hasHwEng = hired.some((s) => s.job === 'hardware' || s.job === 'mascot');

    const cCard = document.createElement('div');
    cCard.className = 's-row is-gold';
    const cInfo = document.createElement('div');
    cInfo.className = 's-row-info';
    const cs1 = document.createElement('strong');
    cs1.textContent = hasCustom ? '👑 幻影自研殿堂主机（已量产统治市场！）' : customCon.name;
    const cs2 = document.createElement('span');
    cs2.textContent = hasCustom
      ? `独占市占率 ${customCon.share}% · 单套高额利润 · 永不退市`
      : `条件：团队拥有【★硬件工程师】(${hasHwEng ? '已就绪✓' : '未就绪'}) · 耗资 ¥${customCon.licenseCost.toLocaleString()} + 💡${customCon.reqRes}`;
    cInfo.appendChild(cs1);
    cInfo.appendChild(cs2);
    cCard.appendChild(cInfo);

    if (!hasCustom) {
      const cb = document.createElement('button');
      cb.type = 'button';
      cb.className = 's-btn s-btn-gold';
      cb.textContent = '启动自研';
      cb.addEventListener('click', () => buyConsoleLicense('custom'));
      cCard.appendChild(cb);
    }
    custBox.appendChild(cCard);

    const clList = document.getElementById('console-license-list');
    clList.textContent = '';
    DATA.CONSOLES.filter((c) => !c.isCustom).forEach((con) => {
      const owned = st.licensedConsoles.includes(con.id);
      const row = document.createElement('div');
      row.className = `s-row${owned ? ' is-blue' : ''}`;
      const info = document.createElement('div');
      info.className = 's-row-info';
      const s1 = document.createElement('strong');
      s1.textContent = `${con.name} (${con.maker})`;
      const s2 = document.createElement('span');
      s2.textContent = `市占率 ${con.share}% · 研发立项费 ¥${con.devFee.toLocaleString()}`;
      info.appendChild(s1);
      info.appendChild(s2);

      const b = document.createElement('button');
      b.type = 'button';
      b.className = owned ? 's-btn' : 's-btn s-btn-gold';
      b.disabled = owned;
      b.textContent = owned ? '已获授权' : `签约 ¥${con.licenseCost.toLocaleString()}`;
      b.addEventListener('click', () => buyConsoleLicense(con.id));
      row.appendChild(info);
      row.appendChild(b);
      clList.appendChild(row);
    });

    // TAB 4: Gamedex Expo, Hall of Fame & Affinity Book
    const exBox = document.getElementById('expo-action-box');
    exBox.textContent = '';
    [
      ['small', '标准独立展位', '粉丝 +180 · 💡+6', 6500],
      ['large', '巨型实机试玩展台', '粉丝 +540 · 💡+14', 18000],
      ['flagship', '全息偶像旗舰特装馆', '粉丝 +1,450 · 💡+30', 42000]
    ].forEach(([tier, name, desc, cost]) => {
      const row = document.createElement('div');
      row.className = 's-row';
      const info = document.createElement('div');
      info.className = 's-row-info';
      const s1 = document.createElement('strong');
      s1.textContent = name;
      const s2 = document.createElement('span');
      s2.textContent = `${desc} · 参展费 ¥${cost.toLocaleString()}`;
      info.appendChild(s1);
      info.appendChild(s2);

      const b = document.createElement('button');
      b.type = 'button';
      b.className = 's-btn s-btn-gold';
      b.textContent = '参展';
      b.addEventListener('click', () => attendGamedexExpo(tier));
      row.appendChild(info);
      row.appendChild(b);
      exBox.appendChild(row);
    });

    document.getElementById('works-total-label').textContent = `累计发售 ${st.works.length} 作`;
    const hofList = document.getElementById('hall-of-fame-list');
    hofList.textContent = '';
    if (!st.works.length) {
      const emp = document.createElement('div');
      emp.className = 'sec-sub';
      emp.textContent = '尚未发售游戏。总评 ≥32 分即可荣登殿堂并解锁高加成【续作开发】！';
      hofList.appendChild(emp);
    } else {
      st.works.forEach((wk) => {
        const row = document.createElement('div');
        row.className = `s-row${wk.isHall ? ' is-gold' : ''}`;
        const info = document.createElement('div');
        info.className = 's-row-info';
        const s1 = document.createElement('strong');
        s1.textContent = `${wk.isPlatinum ? '👑 ' : (wk.isHall ? '🏆 ' : '')}《${wk.title}》 (${wk.score}/40分)`;
        const s2 = document.createElement('span');
        s2.textContent = `${wk.consoleName} · 销量 ${wk.soldUnits.toLocaleString()} 套 · 营收 ¥${wk.revenue.toLocaleString()}`;
        info.appendChild(s1);
        info.appendChild(s2);
        row.appendChild(info);

        if (wk.isHall) {
          const sb = document.createElement('button');
          sb.type = 'button';
          sb.className = 's-btn s-btn-gold';
          sb.textContent = '立项续作';
          sb.addEventListener('click', () => {
            st.sequelSeed = { genreId: wk.genreId, seqNum: (wk.seqNum || 1) + 1 };
            document.getElementById('dev-genre-sel').value = wk.genreId;
            document.getElementById('dev-theme-sel').value = wk.themeId;
            document.getElementById('dev-title-input').value = `${wk.title.replace(/\s+\d+$/, '')} ${(wk.seqNum || 1) + 1}`;
            document.getElementById('ktab-dev').click();
            updateProposalPreview();
            toast(`已载入殿堂续作企划：《${document.getElementById('dev-title-input').value}》（初始品质大幅加成！）`);
          });
          row.appendChild(sb);
        }
        hofList.appendChild(row);
      });
    }

    const comboKeys = Object.keys(st.discoveredCombos);
    document.getElementById('combo-count-label').textContent = `已解锁 ${comboKeys.length} / 80 组`;
    const abList = document.getElementById('affinity-book-list');
    abList.textContent = '';
    if (!comboKeys.length) {
      const emp = document.createElement('div');
      emp.className = 'sec-sub';
      emp.textContent = '每发售一部作品会自动记录「类型×题材」契合度评级。';
      abList.appendChild(emp);
    } else {
      comboKeys.slice(0, 12).forEach((k) => {
        const item = st.discoveredCombos[k];
        const row = document.createElement('div');
        row.className = `s-row${item.tag === 'amazing' ? ' is-gold' : ''}`;
        const info = document.createElement('div');
        info.className = 's-row-info';
        const s1 = document.createElement('strong');
        s1.textContent = `${item.genreName} × ${item.themeName}`;
        const s2 = document.createElement('span');
        s2.textContent = item.rank;
        info.appendChild(s1);
        info.appendChild(s2);
        row.appendChild(info);
        abList.appendChild(row);
      });
    }

    // TAB 5: 3D Office Expansion & Studio Facility Props
    const offBox = document.getElementById('office-upgrade-box');
    offBox.textContent = '';
    const curOff = DATA.OFFICE_TIERS.find((t) => t.lv === st.officeLv);
    const nxtOff = DATA.OFFICE_TIERS.find((t) => t.lv === st.officeLv + 1);
    const oRow = document.createElement('div');
    oRow.className = 's-row is-gold';
    const oInfo = document.createElement('div');
    oInfo.className = 's-row-info';
    const os1 = document.createElement('strong');
    os1.textContent = nxtOff ? `扩建至【${nxtOff.name}】` : `★ 已达最高级【${curOff.name}】(8 工位全开)`;
    const os2 = document.createElement('span');
    os2.textContent = nxtOff
      ? `3D 沙盘面积扩大，工位上限从 ${curOff.maxSeats} 人升至 ${nxtOff.maxSeats} 人 · 费用 ¥${nxtOff.upgradeCost.toLocaleString()}`
      : '秋叶原顶级摩天研发总部满载运转中';
    oInfo.appendChild(os1);
    oInfo.appendChild(os2);
    oRow.appendChild(oInfo);
    if (nxtOff) {
      const ob = document.createElement('button');
      ob.type = 'button';
      ob.className = 's-btn s-btn-gold';
      ob.textContent = '扩建搬迁';
      ob.addEventListener('click', upgradeOfficeTier);
      oRow.appendChild(ob);
    }
    offBox.appendChild(oRow);

    const spList = document.getElementById('studio-props-list');
    spList.textContent = '';
    DATA.STUDIO_PROPS.forEach((pr) => {
      const owned = st.unlockedProps.includes(pr.id);
      const row = document.createElement('div');
      row.className = `s-row${owned ? ' is-blue' : ''}`;
      const info = document.createElement('div');
      info.className = 's-row-info';
      const s1 = document.createElement('strong');
      s1.textContent = pr.name;
      const s2 = document.createElement('span');
      s2.textContent = pr.bonusText;
      info.appendChild(s1);
      info.appendChild(s2);

      const b = document.createElement('button');
      b.type = 'button';
      b.className = owned ? 's-btn' : 's-btn s-btn-gold';
      b.disabled = owned;
      b.textContent = owned ? '已实装' : `添置 ¥${pr.cost.toLocaleString()}`;
      b.addEventListener('click', () => unlockStudioProp(pr.id));
      row.appendChild(info);
      row.appendChild(b);
      spList.appendChild(row);
    });
  }

  function bindEvents() {
    document.querySelectorAll('[data-spd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        st.speed = Number(btn.dataset.spd);
        document.querySelectorAll('[data-spd]').forEach((b) => b.classList.toggle('is-active', b === btn));
        saveState();
      });
    });

    document.getElementById('audio-btn').addEventListener('click', () => {
      st.sound = !st.sound;
      sfx.enabled = st.sound;
      const b = document.getElementById('audio-btn');
      b.textContent = `音效: ${st.sound ? '开' : '关'}`;
      b.setAttribute('aria-pressed', String(st.sound));
      if (st.sound) sfx.cash();
      saveState();
    });

    document.getElementById('cam-rot-btn').addEventListener('click', () => {
      if (dio) dio.rotateCamera(1);
      sfx.pop();
    });

    document.getElementById('cam-zoom-btn').addEventListener('click', () => {
      if (!dio) return;
      const z = dio.toggleZoom();
      document.getElementById('cam-zoom-btn').textContent = z > 1.05 ? '🔍 全景' : '🔍 近景';
    });

    const pxBtn = document.getElementById('cam-pixel-btn');
    const syncPx = () => {
      pxBtn.textContent = st.pixelMode ? '👾 2.5D像素' : '✨ 3D微缩';
      pxBtn.classList.toggle('is-active', st.pixelMode);
    };
    syncPx();
    pxBtn.addEventListener('click', () => {
      st.pixelMode = !st.pixelMode;
      if (dio) dio.setPixelMode(st.pixelMode);
      syncPx();
      saveState();
    });

    window.addEventListener('keydown', (ev) => {
      const tag = document.activeElement ? document.activeElement.tagName : '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (ev.key === 'q' || ev.key === 'Q') { if (dio) dio.rotateCamera(-1); }
      if (ev.key === 'e' || ev.key === 'E') { if (dio) dio.rotateCamera(1); }
    });

    const tabs = Array.from(document.querySelectorAll('.s-tab'));
    const activateTab = (el) => {
      tabs.forEach((t) => {
        const on = t === el;
        t.setAttribute('aria-selected', String(on));
        const p = document.getElementById(t.getAttribute('aria-controls'));
        if (p) p.hidden = !on;
      });
    };
    tabs.forEach((t, idx) => {
      t.addEventListener('click', () => activateTab(t));
      t.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
          ev.preventDefault();
          const nxt = tabs[(idx + (ev.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
          nxt.focus();
          activateTab(nxt);
        }
      });
    });

    ['dev-console-sel', 'dev-genre-sel', 'dev-theme-sel', 'dev-policy-sel'].forEach((id) => {
      document.getElementById(id).addEventListener('change', updateProposalPreview);
    });
    document.getElementById('rand-title-btn').addEventListener('click', randomizeTitle);
    document.getElementById('start-game-btn').addEventListener('click', startGameDevelopment);
    document.getElementById('dlg-close-btn').addEventListener('click', () => {
      document.getElementById('review-dialog').close();
    });

    document.getElementById('export-save-btn').addEventListener('click', () => {
      saveState();
      const blob = new Blob([JSON.stringify(st, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = 'studio-dev-story-3d-save.json';
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 300000);
      toast('已导出工作室存档 (.json)');
    });

    const impFile = document.getElementById('import-save-file');
    document.getElementById('import-save-btn').addEventListener('click', () => impFile.click());
    impFile.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const d = JSON.parse(String(r.result));
          if (!d || !Array.isArray(d.staff)) throw new Error('invalid');
          localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
          loadState();
          rebuild3DOfficeAndActors();
          syncAllUI();
          toast('工作室存档导入成功！');
        } catch (_e) {
          sfx.warn();
          toast('无效的存档文件');
        }
      };
      r.readAsText(f);
      impFile.value = '';
    });

    const rstBtn = document.getElementById('reset-save-btn');
    rstBtn.addEventListener('click', () => {
      if (!rt.resetConfirm) {
        rt.resetConfirm = true;
        rstBtn.textContent = '再次点击确认重置';
        setTimeout(() => {
          rt.resetConfirm = false;
          rstBtn.textContent = '新周目重置';
        }, 3600);
        return;
      }
      rt.resetConfirm = false;
      rstBtn.textContent = '新周目重置';
      st = makeFreshState();
      saveState();
      rebuild3DOfficeAndActors();
      syncAllUI();
      toast('已开启全新第 1 年车库创业周目！');
    });

    window.addEventListener('touchstart', () => sfx.ensure(), { once: true, passive: true });
    window.addEventListener('pagehide', () => saveState());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveState();
    });
  }

  let prevNow = performance.now();
  let uiAcc = 0;

  function loop(now) {
    const dt = Math.min(0.05, (now - prevNow) / 1000);
    prevNow = now;

    if (!document.hidden && dio && dio.ready) {
      stepSimulation(dt);

      const staffTags = rt.actors.map((ac) => {
        const emp = st.staff.find((s) => s.id === ac.staffId);
        return {
          x: ac.x,
          z: ac.z,
          stamPct: emp ? Math.max(0, Math.min(1, emp.stam / emp.maxStam)) : 1,
          emote: ac.emote
        };
      });

      dio.renderFrame(dt, now / 1000, {
        hasActiveJob: Boolean(st.activeJob),
        staffTags,
        floaters: rt.floaters
      });

      uiAcc += dt;
      if (uiAcc >= 0.25) {
        uiAcc = 0;
        syncMonitorFast();
      }
    }
    requestAnimationFrame(loop);
  }

  async function boot() {
    loadState();
    sfx.enabled = st.sound;
    document.getElementById('audio-btn').textContent = `音效: ${st.sound ? '开' : '关'}`;
    document.querySelectorAll('[data-spd]').forEach((b) => {
      b.classList.toggle('is-active', Number(b.dataset.spd) === st.speed);
    });

    bindEvents();
    syncAllUI();

    dio = new window.StudioDiorama3D();
    await dio.initModels();
    dio.setPixelMode(st.pixelMode);
    rebuild3DOfficeAndActors();

    // Optional playtest URL auto-demo (`?autodev=1` starts first RPG development immediately for visual QA!)
    if (new URLSearchParams(location.search).get('autodev') === '1' && !st.activeJob) {
      startGameDevelopment();
    }

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    requestAnimationFrame(loop);
  }

  boot();
})();
