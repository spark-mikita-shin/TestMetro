'use strict';
/* =========================================================
   画面・演出・操作
   ========================================================= */
const $ = (s, r = document) => r.querySelector(s);
function el(tag, attrs = {}, ...kids){
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})){
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return e;
}
const STORE = 'metro-inflation-v1';
const P = (() => { const d = {save: null, opt: {bgm: true, se: true, speed: 1}, high: [], daily: {}, plays: 0, clears: 0}; try{ return Object.assign(d, JSON.parse(localStorage.getItem(STORE) || '{}')); }catch(e){ return d; } })();
const persist = () => { try{ localStorage.setItem(STORE, JSON.stringify(P)); }catch(e){} };
Sound.setOpts(P.opt);
const spd = () => P.opt.speed;
const sleep = ms => spd() ? new Promise(r => setTimeout(r, ms * spd())) : Promise.resolve();
const RES = {money: {n: '金', ic: 'coin', c: '#f0c020'}, meat: {n: '肉', ic: 'steak', c: '#e86a4a'}, elec: {n: '電気', ic: 'bolt', c: '#f8d020'}, chip: {n: 'チップ', ic: 'chip', c: '#e84a6a'}, token: {n: 'トークン', ic: 'token', c: '#2aa88a'}};
const fmt = n => n >= 10000 ? (n / 1000).toFixed(1) + 'k' : String(n);
let S = null, busy = false, disp = null, stopSky = null, mode = null; // mode: 選択中の操作 {type, src}
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

function popup(content, opts = {}){
  const o = el('div', {class: 'pop-back', onclick: e => { if (e.target === o && !opts.modal) o.remove(); }}, el('div', {class: 'pop ' + (opts.cls || '')}, content, opts.noClose ? null : el('button', {class: 'btn small ghost close', onclick: () => o.remove()}, 'とじる')));
  document.body.append(o); return o;
}
const closePops = () => document.querySelectorAll('.pop-back').forEach(x => x.remove());

/* ===== タイトル ===== */
function showTitle(){
  if (stopSky){ stopSky(); stopSky = null; }
  Sound.bgm(0);
  const cv = el('canvas', {class: 'sky-cv big', width: 192, height: 48});
  const fake = {round: 2, cap: 10, city: ['re_tower', 'meat_ranch', 'elec_solar', 'gam_casino', 'pollution', 're_office', 'pol_kombinat', 'elec_nuclear', 're_mall', 'meat_steak'].map((id, i) => ({u: i * 5 + 1, id}))};
  const ctx = cv.getContext('2d'); let raf = 0; const t0 = performance.now();
  const loop = now => { raf = requestAnimationFrame(loop); fake.round = 1 + Math.floor(((now - t0) / 4000) % 5); Art.skyline(ctx, fake, (now - t0) / 1000); };
  raf = requestAnimationFrame(loop); stopSky = () => cancelAnimationFrame(raf);
  const dk = today(), dBest = P.daily[dk];
  $('#app').replaceChildren(el('div', {class: 'title'},
    el('div', {class: 'tart'}, cv, el('div', {class: 'logo'}, el('small', {}, 'ダイス・シティビルダー'), el('b', {}, 'メトロポリス'), el('b', {class: 'l2'}, 'インフレ'))),
    el('p', {class: 'tag'}, '5ラウンド・15ターン。ふくれあがる税金を、ふくれあがる街で払いきれ！'),
    el('div', {class: 'menu'},
      P.save ? el('button', {class: 'btn big gold', onclick: () => { Sound.init(); S = P.save; startGame(); }}, `▶ つづきから（R${P.save.round}・T${P.save.turn}）`) : null,
      el('button', {class: 'btn big' + (P.save ? '' : ' gold'), onclick: () => { Sound.init(); if (P.save && !confirm('中断中のゲームは消えます。よろしいですか？')) return; S = Engine.newRun(); S.mode = 'normal'; P.plays++; startGame(); }}, '新しい街をつくる'),
      el('button', {class: 'btn', onclick: () => { Sound.init(); if (P.save && !confirm('中断中のゲームは消えます。よろしいですか？')) return; S = Engine.newRun(dk); S.mode = 'daily'; S.daily = dk; P.plays++; startGame(); }}, `デイリーチャレンジ（${String(dk).slice(4, 6)}/${String(dk).slice(6)}）`, el('small', {}, dBest != null ? `今日のベスト ${dBest}` : '毎日同じ出目・同じ2択')),
      el('div', {class: 'mrow'}, el('button', {class: 'btn', onclick: showCards}, 'カード一覧'), el('button', {class: 'btn', onclick: showRules}, 'ルール'), el('button', {class: 'btn', onclick: showScores}, 'スコア'), el('button', {class: 'btn', onclick: showSettings}, '設定'))),
    el('p', {class: 'tfoot'}, `プレイ ${P.plays}回・クリア ${P.clears}回`)));
}

/* ===== ゲーム画面 ===== */
function startGame(){
  if (stopSky){ stopSky(); stopSky = null; }
  closePops(); mode = null; disp = null;
  const cv = el('canvas', {class: 'sky-cv', width: 192, height: 48});
  const ctx = cv.getContext('2d'); let raf = 0; const t0 = performance.now();
  const loop = now => { raf = requestAnimationFrame(loop); Art.skyline(ctx, S, (now - t0) / 1000); };
  raf = requestAnimationFrame(loop); stopSky = () => cancelAnimationFrame(raf);
  $('#app').replaceChildren(el('div', {class: 'game'},
    el('header', {class: 'hd'}), el('div', {class: 'skybox'}, cv, el('div', {class: 'phase-tag'})),
    el('div', {class: 'res'}), el('div', {class: 'ratio'}),
    el('div', {class: 'city'}), el('div', {class: 'ctrl'})));
  render(); music();
  afterRender();
}
const music = () => Sound.bgm(['over', 'clear'].includes(S.phase) ? 0 : S.round);
function save(){ P.save = ['over', 'clear'].includes(S.phase) ? null : S; persist(); }

function header(){
  const ti = Engine.taxInfo(S);
  const inTurn = ['roll', 'modify', 'overclock', 'convert'].includes(S.phase);
  let req = ti.required, label;
  if (S.phase === 'shop'){ req = Math.ceil((CONFIG.taxTable[S.round] || 0) * S.taxMult); label = `次はR${S.round + 1}`; }
  else if (S.phase === 'tax') label = '今！';
  else { const rem = CONFIG.turnsPerRound - S.turn + (inTurn ? 1 : 0); label = rem <= 0 ? 'このあと納税' : `残り${rem}ターン`; }
  const hot = S.phase === 'tax' || (S.phase !== 'shop' && CONFIG.turnsPerRound - S.turn + (inTurn ? 1 : 0) <= 1);
  const money = disp ? disp.money : S.money, pct = Math.min(100, money / Math.max(1, req) * 100);
  return [el('div', {class: 'rt'}, el('b', {}, `R${S.round}`), el('small', {}, `/5`), el('span', {}, `T${Math.max(1, S.turn)}/3`)),
    el('div', {class: 'taxbox' + (hot ? ' hot' : '')},
      el('div', {class: 'tx1'}, el('span', {}, '次の納税'), el('b', {}, `${fmt(req)}金`), S.taxMult > 1 ? el('i', {}, `×${S.taxMult}`) : null, el('span', {class: 'left'}, label)),
      el('div', {class: 'tbar'}, el('i', {style: `width:${pct}%`}))),
    el('button', {class: 'btn small mb', onclick: showMenu}, '≡')];
}
function resBar(){
  const R = disp || S;
  const item = (k, v, extra) => el('div', {class: 'ri r-' + k + (k === 'elec' && S.phase === 'overclock' ? ' blink' : '')}, el('img', {src: Art.icon(RES[k].ic), alt: ''}), el('b', {}, fmt(v)), extra || null);
  return [item('money', R.money), item('meat', R.meat), item('elec', R.elec, Engine.has(S, 'elec_battery') ? el('small', {}, '蓄') : null),
    el('div', {class: 'ri r-chip'}, el('img', {src: Art.icon('chip'), alt: ''}), el('span', {class: 'pips'}, Array.from({length: CONFIG.chipRate}, (_, i) => el('i', {class: i < R.chip ? 'on' : ''})))),
    S.tokens ? item('token', S.tokens) : null,
    el('div', {class: 'ri r-slot'}, el('span', {}, `枠 ${S.city.length}/${S.cap}`), Engine.pollution(S) ? el('small', {}, `汚染${Engine.pollution(S)}`) : null)].filter(Boolean);
}
function ratioBar(){
  const r = Engine.catRatio(S), total = Object.values(r).reduce((a, b) => a + b, 0);
  if (!total) return [el('small', {class: 'rnone'}, 'まだ施設がありません')];
  return [el('div', {class: 'rbar'}, Object.entries(r).map(([c, n]) => el('i', {style: `flex:${n};background:${CATS[c].c}`, title: CATS[c].n}))),
    el('div', {class: 'rlabels'}, Object.entries(r).map(([c, n]) => el('span', {style: `color:${CATS[c].c}`}, `${CATS[c].n}${n}`)))];
}
function diceBadge(d){
  if (!d.dice || !d.dice.length) return '';
  if (d.dice[0] === -1) return d.timing === 'TAX_PHASE' ? '納税' : d.timing === 'END_OF_TURN' ? '終' : d.timing === 'ROUND_END' ? 'R終' : '常';
  if (d.dice[0] === 0) return '使う';
  if (d.dice.length === 6) return '毎';
  return d.dice.join('');
}
function tile(x, opts = {}){
  const d = CARDS[x.id], cat = CATS[d.cat] || CATS.SPECIAL;
  const cls = ['tile', 'c-' + d.cat, x.id === 'pollution' ? 'pol' : '', x.id === 'notice' ? 'notice' : '', d.rar ? 'rar-' + d.rar : '', opts.cls || ''].join(' ');
  return el('button', {class: cls, 'data-u': x.u, style: `--cc:${cat.c}`, onclick: () => onTile(x)},
    el('span', {class: 'badge' + (d.dice && d.dice[0] > 0 && S.dice.some(v => d.dice.includes(v)) ? ' hit' : '')}, diceBadge(d)),
    el('img', {src: Art.icon(d.ic), alt: ''}), el('span', {class: 'tn'}, d.name));
}
function render(){
  if (!S) return;
  $('.hd').replaceChildren(...header());
  $('.res').replaceChildren(...resBar());
  $('.ratio').replaceChildren(...ratioBar());
  const city = $('.city');
  const tiles = S.city.map(x => {
    let cls = '';
    if (mode && mode.type === 'grid') cls = Engine.isAuto(x.id) ? 'target' : 'dim';
    else if (mode && mode.type === 'demolish') cls = x.id !== 'notice' && x.u !== mode.src ? 'target' : 'dim';
    else if (S.phase === 'overwrite') cls = x.id !== 'notice' ? 'target danger' : 'dim';
    else if (S.phase === 'overclock' && Engine.overclockList(S).includes(x)) cls = 'glow';
    else if (S.phase === 'convert' && Engine.convertList(S).includes(x)) cls = 'glow';
    else if (S.phase === 'modify' && ((x.id === 'dice_clock' && Engine.canMod(S, 'clock').includes(x)) || (x.id === 'dice_cheat' && Engine.canMod(S, 'cheat').includes(x)) || (x.id === 'dice_magnet' && Engine.canMod(S, 'magnet').includes(x)))) cls = 'glow';
    else if (S.phase === 'roll' && x.id === 'dice_level') cls = 'glow';
    return tile(x, {cls});
  });
  const empty = Array.from({length: Math.max(0, S.cap - S.city.length)}, () => el('div', {class: 'tile empty'}, '空き地'));
  city.replaceChildren(...tiles, ...empty);
  $('.phase-tag').textContent = {draft: S.starter ? '開業準備' : 'ドラフト', overwrite: '上書き', roll: 'ダイス', modify: '出目操作', overclock: 'オーバークロック', convert: '変換・換金', tax: '納税', shop: 'ショップ', over: 'ゲームオーバー', clear: 'クリア'}[S.phase] || '';
  controls();
}
function controls(){
  const c = $('.ctrl'), ph = S.phase;
  const guide = t => el('div', {class: 'guide'}, t);
  const dice = () => el('div', {class: 'dicebox'}, S.dice.map((v, i) => dieEl(v, i)), S.extraDice.map(v => dieEl(v, -1, true)));
  if (busy){ c.replaceChildren(S.dice.length ? dice() : null, guide('……')); return; }
  if (mode){
    const msg = {grid: '高圧送電網：もう一度発動させる施設をタップ', demolish: '解体処理場：壊す施設か汚染をタップ'}[mode.type];
    c.replaceChildren(guide(msg), el('div', {class: 'arow'}, el('button', {class: 'btn ghost', onclick: () => { mode = null; render(); }}, 'やめる')));
    return;
  }
  switch (ph){
    case 'roll': {
      const lv = Engine.has(S, 'dice_level');
      c.replaceChildren(guide(Engine.has(S, 'dice_double') ? 'ゾロ目工場：ダイスを2個振る' : 'ダイスを振って施設を発動させよう'),
        el('div', {class: 'arow'}, el('button', {class: 'btn big gold rollb', onclick: () => act(() => Engine.roll(S), true)}, '🎲 ダイスを振る'),
          lv ? el('button', {class: 'btn lvb', onclick: () => act(() => Engine.useLevel(S), true)}, '平準化', el('small', {}, '[3]と[4]で確定')) : null));
      break; }
    case 'modify': {
      const can = Engine.canModify(S);
      const clock = Engine.canMod(S, 'clock').length, tok = S.tokens, cheat = Engine.canMod(S, 'cheat').length, mag = Engine.canMod(S, 'magnet').length;
      c.replaceChildren(dice(), guide(can ? '出目を変えられます。よければ「確定」' : S.level ? '平準化：[3]と[4]で確定' : '出目が決まった！'),
        can ? el('div', {class: 'mods'}, S.dice.map((v, i) => el('div', {class: 'modrow'}, el('span', {}, `ダイス${S.dice.length > 1 ? i + 1 : ''}`),
          (clock || tok) ? [el('button', {class: 'btn small', disabled: v <= 1 || null, onclick: () => act(() => clock ? Engine.modClock(S, i, -1) : Engine.modToken(S, i, -1))}, `−1${clock ? '（時計塔）' : '（トークン）'}`),
            el('button', {class: 'btn small', disabled: v >= 6 || null, onclick: () => act(() => clock ? Engine.modClock(S, i, 1) : Engine.modToken(S, i, 1))}, `＋1${clock ? '（時計塔）' : '（トークン）'}`)] : null,
          mag ? el('button', {class: 'btn small', onclick: () => pickNumber(n => act(() => Engine.modMagnet(S, i, n)))}, '好きな数（マグネット）') : null)),
          cheat ? el('button', {class: 'btn small', onclick: () => act(() => Engine.modCheat(S), true)}, '振り直す（イカサマダイス）') : null) : null,
        el('div', {class: 'arow'}, el('button', {class: 'btn big gold', onclick: () => act(() => Engine.confirmDice(S))}, '確定して発動！')));
      if (!can) setTimeout(() => { if (S.phase === 'modify' && !busy && !Engine.canModify(S)) act(() => Engine.confirmDice(S)); }, 500 * spd());
      break; }
    case 'overclock':
      c.replaceChildren(dice(), guide(`⚡ 電気 ${S.elec}：光っている施設をタップして電気を使える（電気はターン終了で消える）`),
        el('div', {class: 'arow'}, el('button', {class: 'btn gold', onclick: () => act(() => Engine.endOverclock(S))}, '変換フェイズへ ▶')));
      break;
    case 'convert':
      c.replaceChildren(dice(), guide('光っている施設をタップして、肉を売ったり施設を壊したりできる'),
        el('div', {class: 'arow'}, el('button', {class: 'btn gold', onclick: () => act(() => Engine.endConvert(S))}, 'ターン終了 ▶')));
      break;
    case 'draft': c.replaceChildren(guide(S.starter ? '開業準備：最初の施設をえらぼう' : '施設を1つえらぼう（スキップ不可）')); showDraft(); break;
    case 'overwrite': c.replaceChildren(guide(`街がいっぱい！ 壊す施設か汚染をタップ → 「${CARDS[S.pending.place].name}」を建てる`)); break;
    case 'tax': c.replaceChildren(guide('納税の時間だ…')); showTax(); break;
    case 'shop': c.replaceChildren(guide('ショップ')); showShop(); break;
    case 'over': case 'clear': c.replaceChildren(guide(S.result ? S.result.msg : '')); showResult(); break;
  }
}
function dieEl(v, i, extra){
  const pips = {1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]}[v] || [];
  return el('div', {class: 'die' + (extra ? ' extra' : ''), 'data-i': i}, Array.from({length: 9}, (_, k) => el('i', {class: pips.includes(k) ? 'p' : ''})));
}
function pickNumber(cb){ const o = popup(el('div', {}, el('h3', {}, '出目をえらぶ'), el('div', {class: 'nums'}, [1, 2, 3, 4, 5, 6].map(n => el('button', {class: 'btn', onclick: () => { o.remove(); cb(n); }}, String(n)))))); }

/* ===== タイルをタップ ===== */
function onTile(x){
  if (busy) return;
  const d = CARDS[x.id];
  if (S.phase === 'overwrite'){ if (x.id === 'notice') return; if (!confirm(`「${d.name}」を壊して「${CARDS[S.pending.place].name}」を建てますか？`)) return; return act(() => Engine.overwrite(S, x.u)); }
  if (mode){
    if (mode.type === 'grid' && Engine.isAuto(x.id)){ const src = mode.src; mode = null; return act(() => Engine.useGrid(S, src, x.u)); }
    if (mode.type === 'demolish' && x.id !== 'notice' && x.u !== mode.src){ if (!confirm(`「${d.name}」を壊しますか？`)) return; const src = mode.src; mode = null; return act(() => Engine.demolish(S, src, x.u)); }
    return;
  }
  if (S.phase === 'overclock' && Engine.overclockList(S).includes(x)){
    if (x.id === 'elec_grid'){ mode = {type: 'grid', src: x.u}; Sound.se('click'); return render(); }
    if (x.id === 'elec_extra') return act(() => Engine.useExtra(S, x.u));
    if (x.id === 'elec_linear') return act(() => Engine.useLinear(S, x.u));
  }
  if (S.phase === 'convert' && Engine.convertList(S).includes(x)){
    if (x.id === 'meat_butcher') return sellPopup('精肉加工所', 2 + Engine.sellBonus(S), n => act(() => Engine.butcherSell(S, n)));
    if (x.id === 'pol_demolish'){ mode = {type: 'demolish', src: x.u}; Sound.se('click'); return render(); }
  }
  if (S.phase === 'modify'){
    if (x.id === 'dice_cheat' && Engine.canMod(S, 'cheat').includes(x)) return act(() => Engine.modCheat(S), true);
    if (x.id === 'dice_magnet' && Engine.canMod(S, 'magnet').includes(x)) return pickNumber(n => act(() => Engine.modMagnet(S, 0, n)));
  }
  if (S.phase === 'roll' && x.id === 'dice_level') return act(() => Engine.useLevel(S), true);
  cardInfo(x.id);
}
function cardInfo(id){
  const d = CARDS[id], cat = CATS[d.cat] || CATS.SPECIAL;
  popup(el('div', {class: 'cinfo'}, bigCard(id), el('p', {class: 'note'}, `分類：${cat.n}　${d.rar ? 'レア度：' + d.rar : ''}　処理：${timingName(d.timing)}`)));
}
const timingName = t => ({PASSIVE: '常時', PRODUCE: '基礎生産', OVERCLOCK: '電気を使う', CONVERT: '変換・換金', END_OF_TURN: 'ターン終了時', TAX_PHASE: '納税時', DICE: '出目操作', ROUND_END: 'ラウンド終了時'}[t] || '—');
function bigCard(id, onclick){
  const d = CARDS[id], cat = CATS[d.cat] || CATS.SPECIAL;
  return el('button', {class: 'bigcard rar-' + (d.rar || 'X'), style: `--cc:${cat.c}`, onclick: onclick || null},
    el('div', {class: 'bc-top'}, el('span', {class: 'bc-cat'}, cat.n), d.rar && d.rar !== 'SHOP' ? el('span', {class: 'bc-rar'}, d.rar) : null, el('span', {class: 'bc-dice'}, diceBadge(d) ? (d.dice && d.dice[0] > 0 ? `出目 ${d.dice.join('・')}` : diceBadge(d)) : '')),
    el('img', {src: Art.icon(d.ic), alt: ''}), el('b', {}, d.name), el('p', {}, d.desc), d.price ? el('span', {class: 'price'}, `${d.price}金`) : null);
}
function sellPopup(title, price, cb){
  let n = S.meat;
  const val = el('b', {}), out = el('span', {});
  const upd = () => { val.textContent = n; out.textContent = `→ ${n * price}金`; };
  const o = popup(el('div', {class: 'sell'}, el('h3', {}, `${title}：肉を売る（1つ${price}金）`),
    el('div', {class: 'stepper'}, el('button', {class: 'btn small', onclick: () => { n = Math.max(1, n - 5); upd(); }}, '−5'), el('button', {class: 'btn small', onclick: () => { n = Math.max(1, n - 1); upd(); }}, '−1'), val, el('button', {class: 'btn small', onclick: () => { n = Math.min(S.meat, n + 1); upd(); }}, '＋1'), el('button', {class: 'btn small', onclick: () => { n = Math.min(S.meat, n + 5); upd(); }}, '＋5')),
    out, el('div', {class: 'arow'}, el('button', {class: 'btn', onclick: () => { n = S.meat; upd(); }}, '全部'), el('button', {class: 'btn gold', onclick: () => { o.remove(); cb(n); }}, '売る'))));
  upd();
}

/* ===== アクション＆演出 ===== */
async function act(fn, rolling){
  if (busy) return;
  const before = {money: S.money, meat: S.meat, elec: S.elec, chip: S.chip};
  const ev = fn();
  if (!ev || !ev.length){ render(); return; }
  busy = true; disp = before; mode = null;
  render();
  if (rolling && spd()){ await rollAnim(); }
  let chain = 0, delay = 400;
  for (const e of ev){
    switch (e.t){
      case 'roll': if (!rolling) Sound.se('land'); else Sound.se('land'); break;
      case 'fire': {
        chain++; const tl = tileEl(e.u);
        Sound.se('fire', chain);
        if (tl){ tl.classList.remove('fired'); void tl.offsetWidth; tl.classList.add('fired'); if (e.re) tl.classList.add('refire'); }
        await sleep(delay); delay = Math.max(110, delay * .8);
        break; }
      case 'gain': {
        if (disp[e.res] != null) disp[e.res] += e.n;
        if (e.res === 'money' && e.n > 0) Sound.se('coin', chain);
        floatAt(e.u, `${e.n > 0 ? '+' : ''}${e.n}${RES[e.res] ? RES[e.res].n : ''}${e.note ? ' ' + e.note : ''}`, e.n > 0 ? 'g-' + e.res : 'neg');
        $('.res').replaceChildren(...resBar()); bump(e.res);
        if (spd()) await sleep(60);
        break; }
      case 'miss': Sound.se('miss'); floatAt(e.u, '不発…', 'neg'); { const tl = tileEl(e.u); if (tl){ tl.classList.add('shake'); setTimeout(() => tl.classList.remove('shake'), 300); } } break;
      case 'pollute': Sound.se('pollute'); render(); break;
      case 'unpollute': render(); break;
      case 'chipcash': Sound.se('chip'); disp.money += e.n; disp.chip = S.chip; banner(`チップ換金！ +${e.n}金`, '#a04ac8'); $('.res').replaceChildren(...resBar()); await sleep(500); break;
      case 'discharge': Sound.se('zap'); spark(); disp.elec = S.elec; $('.res').replaceChildren(...resBar()); await sleep(450); break;
      case 'destroy': Sound.se('destroy'); break;
      case 'place': Sound.se('place'); break;
      case 'extradie': Sound.se('land'); banner(`追加ダイス：${e.die}`, '#e8b820', 800); await sleep(500); break;
      case 'phase': if (e.p === 'OVERCLOCK' && spd()){ banner('⚡ オーバークロック！', '#c89010', 700); } break;
      case 'paid': Sound.se('tax'); banner(`納税 ${e.n}金 完了`, '#2a6a4a'); break;
      case 'debt': Sound.se('destroy'); banner('借金した…督促状が届いた', '#5a2a2a', 1300); break;
      case 'round': banner(`ラウンド${e.round} 開始`, '#3a7ac8', 1100); break;
      case 'half': banner('計画倒産！ 納税額が半分に', '#3a3a3a'); break;
      case 'taxup': floatAt(null, '次の納税+10%', 'neg'); break;
      case 'clear': Sound.se('clear'); break;
      case 'over': Sound.se('over'); break;
      case 'buy': Sound.se('buy'); break;
    }
  }
  if (chain >= 5) banner(`${chain}連鎖！`, '#e8584a', 900);
  if (chain > S.stats.chainMax) S.stats.chainMax = chain;
  disp = null; busy = false;
  save(); render(); music(); afterRender();
}
function afterRender(){}
async function rollAnim(){
  Sound.se('roll');
  const box = $('.ctrl .dicebox') || (() => { const b = el('div', {class: 'dicebox'}); $('.ctrl').prepend(b); return b; })();
  for (let k = 0; k < 7; k++){ box.replaceChildren(...S.dice.map((_, i) => dieEl(1 + Math.floor(Math.random() * 6), i))); box.classList.add('rolling'); await sleep(55); }
  box.classList.remove('rolling');
  box.replaceChildren(...S.dice.map((v, i) => dieEl(v, i)));
  Sound.se('land'); await sleep(250);
}
const tileEl = u => u ? $(`.city .tile[data-u="${u}"]`) : null;
function floatAt(u, text, cls){
  if (!spd()) return;
  const city = $('.city'); if (!city) return;
  const t = tileEl(u), f = el('div', {class: 'float ' + cls}, text);
  const cr = city.getBoundingClientRect();
  if (t){ const r = t.getBoundingClientRect(); f.style.left = (r.left - cr.left + r.width / 2) + 'px'; f.style.top = (r.top - cr.top + 4) + 'px'; }
  else { f.style.left = '50%'; f.style.top = '30%'; }
  city.append(f); setTimeout(() => f.remove(), 1000 * spd() + 100);
}
function bump(res){ const r = $('.res .r-' + res); if (r){ r.classList.remove('bump'); void r.offsetWidth; r.classList.add('bump'); } }
function spark(){ if (!spd()) return; const r = $('.res .r-elec'); if (r){ r.classList.add('spark'); setTimeout(() => r.classList.remove('spark'), 600); } }
function banner(text, color = '#1a1828', ms = 1000){ if (!spd()) return; const b = el('div', {class: 'banner', style: `--bc:${color}`}, text); document.body.append(b); setTimeout(() => b.remove(), ms * spd() + 300); }

/* ===== ドラフト・納税・ショップ ===== */
function showDraft(){
  if ($('.draftpop')) return;
  const o = popup(el('div', {class: 'draftpop'}, el('h3', {}, S.starter ? `開業準備（${3 - S.starter}/2）` : `ターン${S.totalTurn} のドラフト`),
    el('p', {class: 'note'}, `どちらか1枚をえらぶ。街の枠 ${S.city.length}/${S.cap}${Engine.freeSlots(S) <= 0 ? '（満杯：既存の施設を1つ壊して建てる）' : ''}`),
    el('div', {class: 'draft2'}, S.offer.map((id, i) => bigCard(id, () => { o.remove(); act(() => Engine.draftPick(S, i)); }))),
    el('button', {class: 'btn small ghost', onclick: () => { o.remove(); setTimeout(() => { const b = el('button', {class: 'btn gold back2', onclick: () => { b.remove(); showDraft(); }}, 'ドラフトにもどる'); $('.ctrl').append(b); }, 10); }}, '街を見る')), {modal: true, noClose: true});
}
function showTax(){
  if ($('.taxpop')) return;
  const ti = Engine.taxInfo(S), canPay = S.money >= ti.required;
  const o = popup(el('div', {class: 'taxpop'}, el('h3', {}, `ラウンド${S.round} 納税`),
    el('table', {class: 'tt'}, el('tr', {}, el('th', {}, '基礎納税額'), el('td', {}, ti.base + '金')),
      ti.mult !== 1 ? el('tr', {}, el('th', {}, '倍率'), el('td', {}, '×' + ti.mult)) : null,
      ti.pol ? el('tr', {}, el('th', {}, '政治献金'), el('td', {}, `-${Math.round((1 - Math.pow(.85, ti.pol)) * 100)}%`)) : null,
      ti.half ? el('tr', {}, el('th', {}, '計画倒産'), el('td', {}, '半額')) : null,
      el('tr', {class: 'big'}, el('th', {}, '支払う額'), el('td', {}, ti.required + '金')),
      el('tr', {}, el('th', {}, '所持金'), el('td', {class: canPay ? 'okc' : 'ngc'}, S.money + '金'))),
    Engine.has(S, 'meat_bbq') && S.meat ? el('button', {class: 'btn', onclick: () => { o.remove(); sellPopup('闇バーベキュー', 6 + Engine.sellBonus(S), n => act(() => Engine.bbqSell(S, n))); }}, `闇バーベキューで肉を売る（肉${S.meat}）`) : null,
    Engine.has(S, 'meat_butcher') && S.meat && !canPay ? el('p', {class: 'note'}, '※精肉加工所は変換フェイズでしか使えません') : null,
    Engine.has(S, 'debt_bankrupt') && !ti.half ? el('button', {class: 'btn', onclick: () => { if (confirm('計画倒産を使いますか？（カードは消えます）')){ o.remove(); act(() => Engine.useBankrupt(S)); } }}, '計画倒産を使う（納税額半分）') : null,
    el('div', {class: 'arow'}, el('button', {class: 'btn gold', disabled: !canPay || null, onclick: () => { o.remove(); act(() => Engine.payTax(S)); }}, canPay ? `${ti.required}金を払う` : 'お金が足りない')),
    !canPay ? el('div', {class: 'arow'},
      Engine.canDebt(S) ? el('button', {class: 'btn debt', onclick: () => { if (!confirm(`借金しますか？\n・持ち金${S.money}金を全部払う\n・次の納税が+${Math.round(CONFIG.debtTaxUp * 100)}%\n・督促状が枠を1つふさぐ`)) return; o.remove(); act(() => Engine.takeDebt(S)); }}, `借金する（残り${Engine.maxDebt(S) - S.debtCount}回）`) : el('span', {class: 'note'}, '借金の上限に達している'),
      el('button', {class: 'btn ghost', onclick: () => { if (confirm('あきらめますか？（ゲームオーバー）')){ o.remove(); act(() => Engine.giveUp(S)); } }}, 'あきらめる')) : null), {modal: true, noClose: true});
}
function showShop(){
  if ($('.shoppop')) return;
  const o = popup(el('div', {class: 'shoppop'}, el('h3', {}, `ショップ（所持金 ${S.money}金）`), el('p', {class: 'note'}, `次の納税：${CONFIG.taxTable[S.round] || '-'}金${S.taxMult > 1 ? `×${S.taxMult}` : ''}　枠 ${S.city.length}/${S.cap}`),
    el('div', {class: 'shoplist'}, S.shop.map(id => { const d = CARDS[id], bought = S.bought.includes(id); return el('div', {class: 'shopitem' + (bought ? ' sold' : '')}, bigCard(id), el('button', {class: 'btn small' + (S.money >= d.price && !bought ? ' gold' : ''), disabled: bought || S.money < d.price || null, onclick: () => { o.remove(); act(() => Engine.buy(S, id)); }}, bought ? '購入済み' : `${d.price}金で買う`)); })),
    el('button', {class: 'btn big gold', onclick: () => { o.remove(); act(() => Engine.nextRound(S)); }}, `ラウンド${S.round + 1}へ ▶`)), {modal: true, noClose: true});
}
function showResult(){
  if ($('.respop')) return;
  const r = S.result; if (!r) return;
  if (!S._scored){
    S._scored = true; if (r.clear) P.clears++;
    P.high.push({score: r.score.total, clear: r.clear, round: S.round, date: new Date().toLocaleDateString('ja-JP'), daily: S.daily || null}); P.high.sort((a, b) => b.score - a.score); P.high = P.high.slice(0, 10);
    if (S.daily) P.daily[S.daily] = Math.max(P.daily[S.daily] || -1e9, r.score.total);
    P.save = null; persist();
  }
  Sound.bgm(0);
  setTimeout(() => popup(el('div', {class: 'respop ' + (r.clear ? 'cl' : 'ov')}, el('div', {class: 'rh'}, r.clear ? '★ GAME CLEAR ★' : 'GAME OVER'), el('p', {}, r.msg),
    el('table', {class: 'tt'}, r.score.parts.map(([n, v]) => el('tr', {}, el('th', {}, n), el('td', {}, v))), el('tr', {class: 'big'}, el('th', {}, 'スコア'), el('td', {}, r.score.total))),
    el('p', {class: 'note'}, `最大連鎖 ${S.stats.chainMax}・1ターン最高 +${S.stats.maxTurnGain}金・借金 ${S.debtCount}回${S.daily ? '・デイリーチャレンジ' : ''}`),
    el('div', {class: 'hist'}, S.history.map(h => el('span', {}, `R${h.round}:${h.debt ? '借金' : h.tax + '金'}`))),
    el('div', {class: 'arow'}, el('button', {class: 'btn gold', onclick: () => { closePops(); S = Engine.newRun(); S.mode = 'normal'; P.plays++; startGame(); }}, 'もう一度'), el('button', {class: 'btn', onclick: () => { closePops(); showTitle(); }}, 'タイトルへ'))), {modal: true, noClose: true}), 600 * spd());
}
function showMenu(){
  const o = popup(el('div', {class: 'menupop'}, el('h3', {}, 'メニュー'),
    el('button', {class: 'btn', onclick: () => { o.remove(); showRules(true); }}, 'ルール'),
    el('button', {class: 'btn', onclick: () => { o.remove(); showCards(true); }}, 'カード一覧'),
    el('button', {class: 'btn', onclick: () => { o.remove(); showSettings(true); }}, '設定'),
    el('button', {class: 'btn', onclick: () => { if (confirm('今の街をすてて、新しく始めますか？')){ o.remove(); S = Engine.newRun(); S.mode = 'normal'; P.plays++; startGame(); } }}, 'やり直す'),
    el('button', {class: 'btn gold', onclick: () => { o.remove(); save(); showTitle(); }}, '中断してタイトルへ（自動セーブ）')));
}

/* ===== サブページ ===== */
function page(title, back, ...kids){
  if (stopSky){ stopSky(); stopSky = null; }
  $('#app').replaceChildren(el('div', {class: 'page'}, el('div', {class: 'ptop'}, el('button', {class: 'btn small', onclick: () => back ? startGame() : showTitle()}, '‹ もどる'), el('h2', {}, title), el('span')), ...kids));
}
function showCards(back){
  const groups = Object.keys(CATS).filter(c => c !== 'SPECIAL');
  page('カード一覧（50枚）', back, el('p', {class: 'pnote'}, 'ドラフト44枚（C 50%・R 33%・SR 17%）＋ショップ6枚。タップでくわしく。'),
    groups.map(cat => el('div', {class: 'box'}, el('h3', {style: `color:${CATS[cat].c}`}, CATS[cat].n),
      el('div', {class: 'clist'}, CARD_LIST.filter(c => c.cat === cat).map(c => el('button', {class: 'crow', onclick: () => cardInfo(c.id)}, el('img', {src: Art.icon(c.ic), alt: ''}), el('span', {class: 'cr rar-' + c.rar}, c.rar), el('b', {}, c.name), el('small', {}, diceBadge(c)), el('p', {}, c.desc)))))),
    el('div', {class: 'box'}, el('h3', {}, '特殊'), Object.values(SPECIAL_CARDS).map(c => el('div', {class: 'crow'}, el('img', {src: Art.icon(c.ic), alt: ''}), el('b', {}, c.name), el('p', {}, c.desc)))));
}
function showRules(back){
  const R = [
    ['目的', '全5ラウンド（1ラウンド3ターン）。各ラウンドの終わりに税金を払う（10→30→80→200→500金）。最後まで払いきればクリア！'],
    ['ターンの流れ', '①ダイスを振る → ②出目を操作（時計塔など）→ ③施設が発動（基礎生産）→ ④電気を使う（オーバークロック）→ ⑤変換・換金 → ⑥ターン終了（電気は放電して0に）→ ⑦2枚から1枚ドラフト'],
    ['施設の右上', '数字＝その出目で発動。「毎」＝毎ターン、「常」＝常に効果、「終」＝ターン終了時、「使う」＝自分でタップして使う、「納税」＝納税のとき。'],
    ['リソース', '金：納税とショップに使う。肉：ためておけて、売って金にする。電気：そのターンのうちに使い切る（バッテリー銀行なら10まで持ち越し）。チップ：ギャンブルのはずれでたまり、3枚で自動的に20金になる。'],
    ['汚染', '汚染は街の枠を1つふさぐゴミ。枠がいっぱいで汚染が出ると罰金。解体処理場やゴミ処理場、ショップの清掃業者で取りのぞける。'],
    ['ドラフト', '毎ターン、2枚から必ず1枚えらぶ（C 50%・R 33%・SR 17%）。街がいっぱいなら、既存の施設か汚染を1つ壊してから建てる。ゲーム開始時は「開業準備」で2枚えらべる。'],
    ['納税と借金', 'お金が足りないときは1回だけ借金できる（持ち金を全部払い、残りは帳消し。ただし次の納税+30%・督促状が枠を1つふさぐ）。借金できないときはゲームオーバー。'],
    ['ショップ', '納税のあと、ショップ専用カードから3枚が並ぶ。余ったお金で買える。'],
    ['デイリーチャレンジ', 'その日はだれでも同じ出目・同じ2択になる（この端末での記録）。'],
    ['スコア', '所持金＋肉＋到達ラウンド×50−借金×30＋1ターン最高かせぎ÷2（クリアで+200）。'],
  ];
  page('ルール', back, R.map(([h, p]) => el('div', {class: 'box'}, el('h3', {}, h), el('p', {}, p))));
}
function showScores(){
  page('スコア', false, el('div', {class: 'box'}, el('h3', {}, 'ハイスコア（この端末）'),
    P.high.length ? el('table', {class: 'tt'}, P.high.map((h, i) => el('tr', {}, el('th', {}, `${i + 1}位`), el('td', {}, h.score), el('td', {}, h.clear ? 'クリア' : `R${h.round}`), el('td', {}, h.daily ? 'デイリー' : ''), el('td', {}, h.date)))) : el('p', {}, 'まだ記録はありません。')),
    el('div', {class: 'box'}, el('p', {}, `プレイ ${P.plays}回・クリア ${P.clears}回`)));
}
function showSettings(back){
  const tg = (label, key) => el('label', {class: 'opt'}, el('span', {}, label), el('input', {type: 'checkbox', ...(P.opt[key] ? {checked: true} : {}), onchange: e => { P.opt[key] = e.target.checked; Sound.setOpts(P.opt); persist(); }}));
  page('設定', back, el('div', {class: 'box'}, tg('BGM', 'bgm'), tg('効果音', 'se'),
    el('div', {class: 'opt'}, el('span', {}, '演出スピード'), el('div', {class: 'seg'}, [['通常', 1], ['2倍速', .5], ['即時', 0]].map(([n, v]) => el('button', {class: 'btn small' + (P.opt.speed === v ? ' on' : ''), onclick: () => { P.opt.speed = v; persist(); showSettings(back); }}, n))))),
    el('div', {class: 'box'}, el('p', {class: 'note'}, '数値の調整は config.js（納税額・レア度確率・初期枠・借金倍率・チップ換金レートなど）で変更できます。'),
      el('button', {class: 'btn ghost', onclick: () => { if (confirm('スコア・中断データをすべて消しますか？')){ localStorage.removeItem(STORE); location.reload(); } }}, 'データをすべて消す')));
}

window.addEventListener('load', () => {
  showTitle();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.hidden) Sound.bgm(0); else if (S && $('.game')) music(); });
});
