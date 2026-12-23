'use strict';
/* =========================================================
   ゲームエンジン（状態遷移と効果の解決）
   phase: roll → modify → (produce) → overclock → convert → draft → (overwrite) → tax → shop
   ========================================================= */
const Engine = (() => {
  const NODE = typeof module !== 'undefined' && typeof CARDS === 'undefined';
  const C = NODE ? require('./cards.js') : {CARDS, DRAFT_POOL, SHOP_LIST, CATS};
  const CFG = NODE ? require('./config.js') : CONFIG;
  // 再現できる乱数（シード対応）
  function rand(S){ let a = S.rng = (S.rng + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  const d6 = S => 1 + Math.floor(rand(S) * 6);
  const pick = (S, arr) => arr[Math.floor(rand(S) * arr.length)];
  const def = id => C.CARDS[id];

  function newRun(seed){
    const sd = seed != null ? seed : Math.floor(Math.random() * 1e9);
    const S = {v: 1, seed: sd, rng: sd, round: 1, turn: 1, totalTurn: 1,
      money: CFG.startMoney, meat: 0, elec: 0, chip: 0, debtCount: 0, debtBonus: 0, taxMult: 1, taxNotice: false,
      cap: CFG.cityCapacity, city: [], uid: 1, tokens: 0,
      phase: 'roll', dice: [], extraDice: [], triggered: [], uses: {}, roundUses: {},
      offer: [], pending: null, shop: [], bought: [], result: null,
      starter: 2, history: [], stats: {produced: 0, maxTurnGain: 0, chainMax: 0, drafted: 0}, turnStartMoney: CFG.startMoney};
    S.phase = 'draft'; S.offer = starterOffer(S);
    return S;
  }
  function starterOffer(S){ const pool = C.DRAFT_POOL.C.filter(id => def(id).timing === 'PRODUCE'); const a = pick(S, pool); let b = pick(S, pool), g = 0; while (b === a && g++ < 10) b = pick(S, pool); return [a, b]; }
  /* ---------- 便利関数 ---------- */
  const has = (S, id) => S.city.filter(x => x.id === id).length;
  const facilities = S => S.city.filter(x => x.id !== 'pollution' && x.id !== 'notice');
  const pollution = S => S.city.filter(x => x.id === 'pollution').length;
  const catCount = (S, cat) => facilities(S).filter(x => def(x.id).cat === cat).length;
  const sellBonus = S => has(S, 'meat_wagyu');
  const freeSlots = S => S.cap - S.city.length;
  const maxDebt = S => CFG.maxDebt + has(S, 'debt_dark') + S.debtBonus;
  const chipValue = S => has(S, 'gam_exchange') ? 35 : CFG.chipValue;
  const taxBase = S => CFG.taxTable[S.round - 1];
  function taxInfo(S){
    const base = taxBase(S);
    let req = Math.ceil(base * S.taxMult);
    const pol = has(S, 'shop_politic'); if (pol) req = Math.ceil(req * Math.pow(.85, pol));
    if (S.halfTax) req = Math.ceil(req / 2);
    return {base, mult: S.taxMult, required: Math.max(0, req), pol, half: !!S.halfTax};
  }

  /* ---------- リソースの増減（演出用イベントを積む） ---------- */
  function gain(S, ev, u, res, n, note){
    if (!n) return;
    const cd = u && cardOf(S, u); if (res === 'meat' && n > 0 && cd && def(cd.id).timing === 'PRODUCE') n *= Math.pow(2, has(S, 'meat_king'));
    if (res === 'money'){ S.money = Math.max(0, S.money + n); if (n > 0) S.stats.produced += n; }
    else if (res === 'meat') S.meat = Math.max(0, S.meat + n);
    else if (res === 'elec') S.elec = Math.max(0, S.elec + n);
    else if (res === 'chip') S.chip += n;
    else if (res === 'token') S.tokens += n;
    else if (res === 'pollution'){ for (let i = 0; i < n; i++) addPollution(S, ev, u); return; }
    ev.push({t: 'gain', u, res, n, note});
    if (res === 'chip') checkChips(S, ev);
  }
  const cardOf = (S, u) => S.city.find(x => x.u === u);
  function addPollution(S, ev, u){
    if (freeSlots(S) > 0){ S.city.push({u: S.uid++, id: 'pollution'}); ev.push({t: 'pollute', u}); }
    else { S.money = Math.max(0, S.money - CFG.pollutionOverflowPenalty); ev.push({t: 'gain', u, res: 'money', n: -CFG.pollutionOverflowPenalty, note: '汚染があふれた'}); }
  }
  function removePollution(S, ev){ const i = S.city.findIndex(x => x.id === 'pollution'); if (i < 0) return false; const [x] = S.city.splice(i, 1); ev.push({t: 'unpollute', u: x.u}); return true; }
  function checkChips(S, ev){ while (S.chip >= CFG.chipRate){ S.chip -= CFG.chipRate; const v = chipValue(S); S.money += v; ev.push({t: 'chipcash', n: v}); } }
  function gamble(S, p){ return rand(S) < p; }

  /* ---------- 施設の効果（PRODUCE と自動CONVERT） ---------- */
  function effect(S, x, ev, die){
    const id = x.id, u = x.u, bonus = sellBonus(S);
    switch (id){
      case 'meat_ranch': case 'meat_chicken': gain(S, ev, u, 'meat', 3); break;
      case 'meat_yatai': { const k = Math.min(3, S.meat); if (k){ gain(S, ev, u, 'meat', -k); gain(S, ev, u, 'money', k * (3 + bonus)); } else ev.push({t: 'miss', u}); break; }
      case 'meat_steak': { const k = Math.min(6, S.meat); if (k){ gain(S, ev, u, 'meat', -k); gain(S, ev, u, 'money', k * (4 + bonus)); } else ev.push({t: 'miss', u}); break; }
      case 'elec_solar': case 'elec_wind': gain(S, ev, u, 'elec', 3); break;
      case 'elec_coal': gain(S, ev, u, 'elec', 6); gain(S, ev, u, 'pollution', 1); break;
      case 'elec_factory': if (S.elec >= 3){ gain(S, ev, u, 'elec', -3); gain(S, ev, u, 'money', 8); } else ev.push({t: 'miss', u}); break;
      case 'elec_nuclear': gain(S, ev, u, 'elec', 8); if (die === 1) gain(S, ev, u, 'pollution', 2); break;
      case 'gam_pachinko': if (gamble(S, .5)) gain(S, ev, u, 'money', 8, '当たり！'); else gain(S, ev, u, 'chip', 1, 'はずれ'); break;
      case 'gam_lottery': if (gamble(S, 1 / 3)) gain(S, ev, u, 'money', 40, '大当たり！'); else gain(S, ev, u, 'chip', 1, 'はずれ'); break;
      case 'gam_horse': { const bet = Math.min(20, S.money); if (!bet){ ev.push({t: 'miss', u}); break; } if (gamble(S, .5)) gain(S, ev, u, 'money', bet, '的中！'); else { gain(S, ev, u, 'money', -bet, 'はずれ'); gain(S, ev, u, 'chip', 1); } break; }
      case 'gam_casino': { const bet = Math.min(100, Math.floor(S.money / 2)); if (!bet){ ev.push({t: 'miss', u}); break; } if (gamble(S, .5)) gain(S, ev, u, 'money', bet, 'ジャックポット！'); else { gain(S, ev, u, 'money', -bet, 'はずれ'); gain(S, ev, u, 'chip', 2); } break; }
      case 'pol_dump': if (removePollution(S, ev)) gain(S, ev, u, 'money', 6); else ev.push({t: 'miss', u}); break;
      case 'pol_chem': gain(S, ev, u, 'money', 7); gain(S, ev, u, 'pollution', 1); break;
      case 'pol_trashpower': gain(S, ev, u, 'elec', Math.max(2, pollution(S) * 3)); break;
      case 'pol_kombinat': gain(S, ev, u, 'money', 25); gain(S, ev, u, 'pollution', 1); break;
      case 're_apart': gain(S, ev, u, 'money', 2 + 2 * catCount(S, 'REAL_ESTATE')); break;
      case 're_office': gain(S, ev, u, 'money', 4 + 3 * catCount(S, 'REAL_ESTATE')); break;
      case 're_tower': gain(S, ev, u, 'money', 8 * catCount(S, 'REAL_ESTATE')); break;
      case 're_mall': { const all = catCount(S, 'MEAT') && catCount(S, 'ELECTRIC') && catCount(S, 'POLLUTION'); gain(S, ev, u, 'money', all ? 30 : 15, all ? '2倍！' : ''); break; }
      case 'debt_loan': gain(S, ev, u, 'money', 3); break;
      default: return false;
    }
    return true;
  }
  const isAuto = id => { const d = def(id); return d && (d.timing === 'PRODUCE' || (d.timing === 'CONVERT' && d.dice[0] > 0)); };
  const triggersOn = (id, v) => { const d = def(id); return d && d.dice && d.dice.includes(v); };

  /* ---------- ダイス ---------- */
  function diceCount(S){ return has(S, 'dice_double') ? 2 : 1; }
  function roll(S){
    if (S.phase !== 'roll') return [];
    S.turnStartMoney = S.money;
    S.dice = Array.from({length: diceCount(S)}, () => d6(S)); S.level = false;
    S.phase = 'modify';
    return [{t: 'roll', dice: S.dice.slice()}];
  }
  function useLevel(S){
    if (S.phase !== 'roll' || !has(S, 'dice_level')) return [];
    S.turnStartMoney = S.money;
    S.dice = [3, 4]; S.level = true; S.phase = 'modify';
    return [{t: 'roll', dice: [3, 4], level: true}];
  }
  const useKey = (u, k) => u + ':' + k;
  function canMod(S, kind){
    if (S.phase !== 'modify' || S.level) return [];
    const ids = {clock: 'dice_clock', cheat: 'dice_cheat', magnet: 'dice_magnet'}[kind];
    return S.city.filter(x => x.id === ids && !(kind === 'magnet' ? S.roundUses[useKey(x.u, kind)] : S.uses[useKey(x.u, kind)]));
  }
  function modClock(S, i, d){ const x = canMod(S, 'clock')[0]; if (!x) return []; S.dice[i] = clamp(S.dice[i] + d); S.uses[useKey(x.u, 'clock')] = 1; return [{t: 'mod', u: x.u}]; }
  function modToken(S, i, d){ if (S.phase !== 'modify' || S.level || S.tokens < 1) return []; S.tokens--; S.dice[i] = clamp(S.dice[i] + d); return [{t: 'mod'}]; }
  function modCheat(S){ const x = canMod(S, 'cheat')[0]; if (!x) return []; S.dice = S.dice.map(() => d6(S)); S.uses[useKey(x.u, 'cheat')] = 1; return [{t: 'roll', dice: S.dice.slice(), u: x.u}]; }
  function modMagnet(S, i, v){ const x = canMod(S, 'magnet')[0]; if (!x) return []; S.dice[i] = clamp(v); S.roundUses[useKey(x.u, 'magnet')] = 1; return [{t: 'mod', u: x.u}]; }
  const clamp = v => Math.max(1, Math.min(6, v));
  const canModify = S => S.phase === 'modify' && !S.level && (S.tokens > 0 || canMod(S, 'clock').length || canMod(S, 'cheat').length || canMod(S, 'magnet').length);

  /* ---------- 解決：PRODUCE ---------- */
  function confirmDice(S){
    if (S.phase !== 'modify') return [];
    const ev = [{t: 'phase', p: 'PRODUCE'}];
    S.triggered = [];
    for (const v of S.dice) produceFor(S, v, ev);
    S.phase = 'overclock';
    if (!overclockAvailable(S)) return ev.concat(toConvert(S));
    ev.push({t: 'phase', p: 'OVERCLOCK'});
    return ev;
  }
  function produceFor(S, v, ev){
    for (const x of S.city.slice()){
      const d = def(x.id); if (!d || d.timing !== 'PRODUCE' || !triggersOn(x.id, v)) continue;
      if (!S.city.includes(x)) continue;
      ev.push({t: 'fire', u: x.u, die: v});
      effect(S, x, ev, v); S.triggered.push({u: x.u, die: v});
    }
  }
  /* ---------- OVERCLOCK（電気を使う） ---------- */
  function overclockList(S){
    return S.city.filter(x => {
      const id = x.id;
      if (id === 'elec_grid') return S.elec >= 3 && (S.uses[useKey(x.u, 'grid')] || 0) < 2 && S.city.some(y => isAuto(y.id));
      if (id === 'elec_extra') return S.elec >= 4 && !S.uses[useKey(x.u, 'extra')];
      if (id === 'elec_linear') return S.elec >= 6 && !S.uses[useKey(x.u, 'linear')] && S.triggered.length > 0;
      return false;
    });
  }
  const overclockAvailable = S => overclockList(S).length > 0;
  function useGrid(S, srcU, targetU){
    const src = cardOf(S, srcU), tg = cardOf(S, targetU);
    if (S.phase !== 'overclock' || !src || !tg || !isAuto(tg.id) || !overclockList(S).includes(src)) return [];
    const ev = []; S.elec -= 3; ev.push({t: 'gain', u: srcU, res: 'elec', n: -3}); S.uses[useKey(srcU, 'grid')] = (S.uses[useKey(srcU, 'grid')] || 0) + 1;
    ev.push({t: 'fire', u: tg.u, re: true}); effect(S, tg, ev, 0);
    if (def(tg.id).timing === 'PRODUCE') S.triggered.push({u: tg.u, die: 0});
    return ev;
  }
  function useExtra(S, srcU){
    const src = cardOf(S, srcU); if (S.phase !== 'overclock' || !src || !overclockList(S).includes(src)) return [];
    const ev = []; S.elec -= 4; ev.push({t: 'gain', u: srcU, res: 'elec', n: -4}); S.uses[useKey(srcU, 'extra')] = 1;
    const v = d6(S); S.extraDice.push(v); ev.push({t: 'extradie', die: v});
    produceFor(S, v, ev);
    return ev;
  }
  function useLinear(S, srcU){
    const src = cardOf(S, srcU); if (S.phase !== 'overclock' || !src || !overclockList(S).includes(src)) return [];
    const ev = []; S.elec -= 6; ev.push({t: 'gain', u: srcU, res: 'elec', n: -6}); S.uses[useKey(srcU, 'linear')] = 1;
    for (const tr of S.triggered.slice()){ const x = cardOf(S, tr.u); if (!x) continue; ev.push({t: 'fire', u: x.u, re: true}); effect(S, x, ev, tr.die); }
    return ev;
  }
  function endOverclock(S){ if (S.phase !== 'overclock') return []; return toConvert(S); }
  /* ---------- CONVERT ---------- */
  function toConvert(S){
    const ev = [{t: 'phase', p: 'CONVERT'}];
    for (const v of [...S.dice, ...S.extraDice]){
      for (const x of S.city.slice()){
        const d = def(x.id); if (!d || d.timing !== 'CONVERT' || !triggersOn(x.id, v) || !S.city.includes(x)) continue;
        ev.push({t: 'fire', u: x.u, die: v}); effect(S, x, ev, v);
      }
    }
    S.phase = 'convert';
    if (!convertAvailable(S)) return ev.concat(endTurn(S));
    return ev;
  }
  function convertList(S){
    return S.city.filter(x => {
      if (x.id === 'meat_butcher') return S.meat > 0;
      if (x.id === 'pol_demolish') return !S.uses[useKey(x.u, 'demolish')] && S.city.some(y => y.id !== 'notice' && y.u !== x.u);
      return false;
    });
  }
  const convertAvailable = S => convertList(S).length > 0;
  function butcherSell(S, n){
    if (S.phase !== 'convert' || !has(S, 'meat_butcher')) return [];
    n = Math.min(n, S.meat); if (n <= 0) return [];
    const u = S.city.find(x => x.id === 'meat_butcher').u, ev = [];
    gain(S, ev, u, 'meat', -n); gain(S, ev, u, 'money', n * (2 + sellBonus(S)));
    return ev;
  }
  function demolish(S, srcU, targetU){
    const src = cardOf(S, srcU), tg = cardOf(S, targetU);
    if (S.phase !== 'convert' || !src || !tg || tg.id === 'notice' || tg.u === srcU || S.uses[useKey(srcU, 'demolish')]) return [];
    const ev = []; S.uses[useKey(srcU, 'demolish')] = 1;
    S.city.splice(S.city.indexOf(tg), 1); ev.push({t: 'destroy', u: tg.u, id: tg.id});
    gain(S, ev, srcU, 'money', tg.id === 'pollution' ? 10 : 4);
    return ev;
  }
  function endConvert(S){ if (S.phase !== 'convert') return []; return endTurn(S); }
  /* ---------- TURN_END ---------- */
  function endTurn(S){
    const ev = [{t: 'phase', p: 'END_OF_TURN'}];
    for (const x of S.city.slice()){
      const u = x.u;
      switch (x.id){
        case 'meat_aging': if (S.meat){ ev.push({t: 'fire', u}); gain(S, ev, u, 'meat', Math.min(40, Math.ceil(S.meat * .25))); } break;
        case 'elec_dc': if (S.elec){ ev.push({t: 'fire', u}); gain(S, ev, u, 'money', S.elec * 3); } break;
        case 'gam_vegas': ev.push({t: 'fire', u}); gain(S, ev, u, 'money', 5 * catCount(S, 'GAMBLE')); gain(S, ev, u, 'chip', 1); break;
        case 're_slum': ev.push({t: 'fire', u}); gain(S, ev, u, 'money', 2 + 2 * pollution(S)); break;
        case 're_bank': if (S.money){ ev.push({t: 'fire', u}); gain(S, ev, u, 'money', Math.min(40, Math.floor(S.money * .1))); } break;
      }
    }
    const carry = has(S, 'elec_battery') ? CFG.batteryCarry : 0;
    if (S.elec > carry){ ev.push({t: 'discharge', n: S.elec - carry}); S.elec = carry; }
    const g = S.money - S.turnStartMoney; if (g > S.stats.maxTurnGain) S.stats.maxTurnGain = g;
    S.phase = 'draft';
    S.offer = makeOffer(S);
    ev.push({t: 'phase', p: 'DRAFT'});
    return ev;
  }
  /* ---------- DRAFT ---------- */
  function makeOffer(S){
    const out = [];
    for (let i = 0; i < 2; i++){
      const rar = CFG.rarityByDie[d6(S)];
      let id = pick(S, C.DRAFT_POOL[rar]), guard = 0;
      while (out.includes(id) && guard++ < 10) id = pick(S, C.DRAFT_POOL[rar]);
      out.push(id);
    }
    return out;
  }
  function draftPick(S, i){
    if (S.phase !== 'draft') return [];
    const id = S.offer[i]; if (!id) return [];
    S.stats.drafted++;
    if (freeSlots(S) > 0) return place(S, id);
    S.pending = {place: id}; S.phase = 'overwrite';
    return [{t: 'full'}];
  }
  function overwrite(S, targetU){
    if (S.phase !== 'overwrite') return [];
    const tg = cardOf(S, targetU); if (!tg || tg.id === 'notice') return [];
    const ev = [{t: 'destroy', u: tg.u, id: tg.id}];
    S.city.splice(S.city.indexOf(tg), 1);
    const id = S.pending.place; S.pending = null;
    return ev.concat(place(S, id));
  }
  function place(S, id){
    const ev = []; const x = {u: S.uid++, id}; S.city.push(x);
    ev.push({t: 'place', u: x.u, id});
    if (id === 'debt_loan'){ gain(S, ev, x.u, 'money', 20); S.taxMult = +(S.taxMult + .1).toFixed(2); ev.push({t: 'taxup', n: .1}); }
    if (id === 'debt_dark') gain(S, ev, x.u, 'money', 15);
    return ev.concat(afterPlace(S));
  }
  function afterPlace(S){
    if (S.starter > 0){ S.starter--; if (S.starter > 0){ S.offer = starterOffer(S); S.phase = 'draft'; return [{t: 'starter'}]; } S.phase = 'roll'; return [{t: 'turn'}]; }
    if (S.turn >= CFG.turnsPerRound){ S.phase = 'tax'; S.halfTax = false; return [{t: 'phase', p: 'TAX'}]; }
    return nextTurn(S);
  }
  function nextTurn(S){
    S.turn++; S.totalTurn++; S.phase = 'roll'; S.dice = []; S.extraDice = []; S.triggered = []; S.uses = {}; S.offer = [];
    return [{t: 'turn'}];
  }
  /* ---------- TAX ---------- */
  function bbqSell(S, n){
    if (S.phase !== 'tax' || !has(S, 'meat_bbq')) return [];
    n = Math.min(n, S.meat); if (n <= 0) return [];
    const u = S.city.find(x => x.id === 'meat_bbq').u, ev = [];
    gain(S, ev, u, 'meat', -n); gain(S, ev, u, 'money', n * (6 + sellBonus(S)));
    return ev;
  }
  function useBankrupt(S){
    if (S.phase !== 'tax' || S.halfTax) return [];
    const x = S.city.find(y => y.id === 'debt_bankrupt'); if (!x) return [];
    S.city.splice(S.city.indexOf(x), 1); S.halfTax = true;
    return [{t: 'destroy', u: x.u, id: x.id}, {t: 'half'}];
  }
  function payTax(S){
    if (S.phase !== 'tax') return [];
    const ti = taxInfo(S); if (S.money < ti.required) return [];
    S.money -= ti.required;
    const ev = [{t: 'paid', n: ti.required}];
    S.taxMult = 1; S.halfTax = false;
    const ni = S.city.findIndex(x => x.id === 'notice'); if (ni >= 0){ ev.push({t: 'destroy', u: S.city[ni].u, id: 'notice'}); S.city.splice(ni, 1); }
    return ev.concat(roundClear(S, ti.required, false));
  }
  const canDebt = S => S.debtCount < maxDebt(S);
  function takeDebt(S){
    if (S.phase !== 'tax' || !canDebt(S)) return [];
    const ti = taxInfo(S), paid = S.money;
    S.money = 0; S.debtCount++;
    const ev = [{t: 'debt', paid, rest: ti.required - paid}];
    S.taxMult = +(1 + CFG.debtTaxUp).toFixed(2); S.halfTax = false;
    if (!S.city.some(x => x.id === 'notice')){
      if (freeSlots(S) <= 0){ const f = facilities(S); const victim = S.city.find(x => x.id === 'pollution') || f[f.length - 1]; if (victim){ S.city.splice(S.city.indexOf(victim), 1); ev.push({t: 'destroy', u: victim.u, id: victim.id}); } }
      const x = {u: S.uid++, id: 'notice'}; S.city.push(x); ev.push({t: 'place', u: x.u, id: 'notice'});
    }
    return ev.concat(roundClear(S, paid, true));
  }
  function giveUp(S){ if (S.phase !== 'tax') return []; S.phase = 'over'; S.result = {clear: false, msg: `ラウンド${S.round}の税金が払えなかった…`, score: score(S)}; return [{t: 'over'}]; }
  function roundClear(S, paid, debt){
    S.history.push({round: S.round, tax: paid, money: S.money, debt});
    if (S.round >= CFG.roundsPerGame){ S.phase = 'clear'; S.result = {clear: true, msg: '5ラウンドの税金をすべて乗りきった！ 完全脱税（？）達成！', score: score(S)}; return [{t: 'clear'}]; }
    S.phase = 'shop'; S.bought = [];
    const pool = C.SHOP_LIST.slice(); S.shop = [];
    for (let i = 0; i < Math.min(CFG.shopShow, pool.length); i++){ const k = Math.floor(rand(S) * pool.length); S.shop.push(pool.splice(k, 1)[0]); }
    return [{t: 'phase', p: 'SHOP'}];
  }
  /* ---------- SHOP ---------- */
  function buy(S, id){
    if (S.phase !== 'shop' || !S.shop.includes(id) || S.bought.includes(id)) return [];
    const d = def(id); if (S.money < d.price) return [];
    if (!d.use && freeSlots(S) <= 0) return [{t: 'nofit'}];
    S.money -= d.price; S.bought.push(id);
    const ev = [{t: 'buy', id, n: d.price}];
    switch (id){
      case 'shop_token': S.tokens += 3; break;
      case 'shop_expand': S.cap++; break;
      case 'shop_clean': while (removePollution(S, ev)); break;
      case 'shop_insure': S.debtBonus++; break;
      default: { const x = {u: S.uid++, id}; S.city.push(x); ev.push({t: 'place', u: x.u, id}); }
    }
    return ev;
  }
  function nextRound(S){
    if (S.phase !== 'shop') return [];
    const ev = [];
    for (const x of S.city.filter(y => y.id === 'shop_cold')){ const k = Math.floor(S.meat / 10) * 3; if (k){ ev.push({t: 'fire', u: x.u}); gain(S, ev, x.u, 'meat', k); } }
    S.round++; S.turn = 0; S.roundUses = {};
    return ev.concat(nextTurn(S), [{t: 'round', round: S.round}]);
  }
  /* ---------- スコア ---------- */
  function score(S){
    const parts = [['所持金', S.money], ['肉 ×1', S.meat], ['到達ラウンド ×50', (S.phase === 'clear' ? 5 : S.round - 1) * 50], ['借金 ×-30', -S.debtCount * 30], ['1ターン最高かせぎ ÷2', Math.floor(S.stats.maxTurnGain / 2)]];
    if (S.phase === 'clear') parts.push(['クリアボーナス', 200]);
    return {total: parts.reduce((a, p) => a + p[1], 0), parts};
  }
  function catRatio(S){ const r = {}; for (const x of facilities(S)){ const c = def(x.id).cat; r[c] = (r[c] || 0) + 1; } return r; }
  return {newRun, roll, useLevel, canMod, canModify, modClock, modToken, modCheat, modMagnet, confirmDice, overclockList, useGrid, useExtra, useLinear, endOverclock, convertList, butcherSell, demolish, endConvert,
    draftPick, overwrite, bbqSell, useBankrupt, payTax, takeDebt, canDebt, giveUp, buy, nextRound, taxInfo, freeSlots, has, facilities, pollution, isAuto, maxDebt, score, catRatio, sellBonus, def};
})();
if (typeof module !== 'undefined') module.exports = Engine;
