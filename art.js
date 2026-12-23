'use strict';
/* =========================================================
   ドット絵（カードアイコン・街のスカイライン）とサウンド
   ========================================================= */
const Art = (() => {
  let g = null;
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const disc = (cx, cy, r, c) => { for (let y = -r; y <= r; y++){ const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y))); R(cx - w, cy + y, w * 2, 1, c); } };
  const K = '#1a1828';
  const ICONS = {
    cow: () => { R(2, 6, 10, 6, '#f4f4f4'); R(4, 7, 3, 3, K); R(9, 9, 2, 2, K); R(11, 4, 4, 5, '#f4f4f4'); R(12, 8, 3, 2, '#f0a0a0'); R(12, 5, 1, 1, K); R(11, 3, 1, 1, '#c8a060'); R(14, 3, 1, 1, '#c8a060'); for (const x of [3, 5, 8, 10]) R(x, 12, 1, 3, K); },
    chicken: () => { disc(7, 9, 5, '#f8f4e8'); R(10, 3, 4, 5, '#f8f4e8'); R(11, 1, 2, 2, '#e83a3a'); R(14, 5, 2, 1, '#f0a020'); R(12, 4, 1, 1, K); R(5, 14, 1, 2, '#f0a020'); R(8, 14, 1, 2, '#f0a020'); },
    knife: () => { for (let i = 0; i < 9; i++) R(3 + i, 11 - i, 3, 2, '#d8dce8'); R(11, 2, 3, 2, '#d8dce8'); R(1, 12, 4, 3, '#8a5a2a'); },
    skewer: () => { for (let i = 0; i < 13; i++) R(2 + i, 13 - i, 1, 1, '#c8a060'); for (const [x, y] of [[5, 9], [8, 6], [11, 3]]) { disc(x, y, 2, '#a85a2a'); R(x - 1, y - 1, 1, 1, '#e88a4a'); } },
    fridge: () => { R(4, 1, 8, 14, '#d8e8f0'); R(4, 6, 8, 1, '#8aa0b0'); R(10, 3, 1, 2, '#8aa0b0'); R(10, 8, 1, 3, '#8aa0b0'); R(5, 2, 2, 1, '#fff'); },
    steak: () => { disc(8, 9, 6, '#a83a2a'); disc(8, 9, 4, '#c8503a'); R(6, 7, 3, 1, '#f0c0a0'); R(9, 11, 2, 1, '#f0c0a0'); R(13, 4, 2, 5, '#f0f0e0'); },
    crown: () => { R(2, 6, 12, 7, '#f0c020'); R(2, 3, 2, 3, '#f0c020'); R(7, 2, 2, 4, '#f0c020'); R(12, 3, 2, 3, '#f0c020'); R(4, 9, 2, 2, '#e83a3a'); R(10, 9, 2, 2, '#3a8ae8'); R(2, 12, 12, 1, '#c89010'); },
    fire: () => { disc(8, 11, 5, '#e85a20'); R(6, 3, 4, 6, '#e85a20'); R(7, 1, 2, 2, '#e85a20'); disc(8, 12, 3, '#f8c040'); R(2, 14, 12, 2, '#5a5a5a'); },
    solar: () => { for (let y = 0; y < 8; y++) R(2 + y * .5, 4 + y, 12, 1, y % 2 ? '#2a4a8a' : '#3a6ac8'); R(7, 12, 2, 3, '#8a8a8a'); R(12, 1, 3, 3, '#f8d040'); },
    wind: () => { R(7, 6, 2, 10, '#d8d8e0'); R(7, 1, 2, 6, '#f4f4f8'); R(1, 6, 6, 2, '#f4f4f8'); R(9, 7, 5, 2, '#f4f4f8'); disc(8, 7, 1, '#8a8a9a'); },
    chimney: () => { R(2, 8, 12, 7, '#8a6a5a'); R(9, 3, 3, 6, '#6a5a4a'); disc(10, 2, 2, '#9a9a9a'); disc(13, 1, 1, '#b0b0b0'); R(4, 10, 2, 2, '#f8d040'); },
    gear: () => { disc(8, 8, 6, '#9aa0b0'); for (const [x, y] of [[7, 0], [7, 14], [0, 7], [14, 7]]) R(x, y, 2, 2, '#9aa0b0'); disc(8, 8, 2, K); },
    bolt: () => { R(8, 1, 4, 2, '#f8d020'); R(6, 3, 4, 3, '#f8d020'); R(4, 6, 8, 2, '#f8d020'); R(7, 8, 4, 3, '#f8d020'); R(5, 11, 4, 3, '#f8d020'); R(4, 14, 2, 1, '#f8d020'); },
    battery: () => { R(3, 4, 10, 9, '#3a3a4a'); R(6, 2, 4, 2, '#3a3a4a'); R(4, 9, 8, 3, '#4ad84a'); R(4, 7, 8, 2, '#4ad84a'); },
    server: () => { for (let i = 0; i < 3; i++){ R(3, 2 + i * 4, 10, 3, '#4a5a6a'); R(4, 3 + i * 4, 1, 1, '#4af04a'); R(6, 3 + i * 4, 1, 1, '#f0a020'); } R(7, 14, 2, 2, '#8a8a8a'); },
    atom: () => { disc(8, 8, 2, '#f8d040'); for (let a = 0; a < 3; a++) for (let t = 0; t < 24; t++){ const th = t / 24 * Math.PI * 2, x = Math.cos(th) * 6, y = Math.sin(th) * 2.4, r = a * Math.PI / 3; R(8 + x * Math.cos(r) - y * Math.sin(r), 8 + x * Math.sin(r) + y * Math.cos(r), 1, 1, '#4ad8f0'); } },
    train: () => { R(1, 6, 13, 6, '#e8e8f0'); R(12, 7, 3, 4, '#e8e8f0'); R(2, 7, 9, 2, '#3a6ac8'); R(1, 11, 14, 1, '#e83a3a'); R(0, 13, 16, 1, '#5a5a6a'); },
    slot: () => { R(2, 3, 12, 11, '#c83a6a'); R(3, 5, 10, 4, '#fff'); R(4, 6, 2, 2, '#e83a3a'); R(7, 6, 2, 2, '#e83a3a'); R(10, 6, 2, 2, '#e83a3a'); R(14, 4, 1, 5, '#8a8a8a'); disc(14, 3, 1, '#e83a3a'); },
    ticket: () => { R(1, 4, 14, 8, '#f8e080'); R(1, 7, 1, 2, '#2a3048'); R(14, 7, 1, 2, '#2a3048'); R(4, 6, 8, 1, '#c84a2a'); R(4, 9, 5, 1, '#c84a2a'); },
    horse: () => { R(3, 7, 9, 4, '#8a5a3a'); R(10, 3, 3, 6, '#8a5a3a'); R(12, 3, 3, 2, '#8a5a3a'); R(9, 2, 2, 3, '#3a2a1a'); for (const x of [3, 5, 9, 11]) R(x, 11, 1, 4, '#5a3a2a'); R(2, 7, 1, 4, '#3a2a1a'); },
    chip: () => { disc(8, 8, 6, '#e83a3a'); disc(8, 8, 4, '#fff'); disc(8, 8, 3, '#e83a3a'); for (const [x, y] of [[7, 1], [7, 13], [1, 7], [13, 7]]) R(x, y, 2, 2, '#fff'); },
    coin: () => { disc(8, 8, 6, '#f0c020'); disc(8, 8, 4, '#f8d860'); R(7, 5, 2, 6, '#c89010'); },
    neon: () => { R(2, 2, 12, 12, '#2a1a3a'); R(4, 4, 8, 1, '#ff4ad8'); R(4, 7, 8, 1, '#4af0f0'); R(4, 10, 8, 1, '#f8f04a'); R(3, 13, 10, 2, '#5a4a6a'); },
    truck: () => { R(1, 5, 9, 7, '#3a8a5a'); R(10, 7, 5, 5, '#e8e8e8'); R(11, 8, 3, 2, '#7ab8e8'); disc(4, 13, 2, K); disc(12, 13, 2, K); },
    flask: () => { R(6, 1, 4, 5, '#d8e8f0'); for (let y = 0; y < 8; y++) R(5 - y * .5, 6 + y, 6 + y, 1, y > 2 ? '#7ad84a' : '#d8e8f0'); disc(9, 9, 1, '#c8f0a0'); },
    hammer: () => { R(3, 2, 9, 4, '#8a8a9a'); R(7, 6, 2, 9, '#8a5a2a'); R(3, 2, 2, 4, '#5a5a6a'); },
    recycle: () => { disc(8, 8, 6, '#3aa85a'); disc(8, 8, 3, '#f8f4e8'); R(7, 1, 2, 3, '#f8f4e8'); },
    factory: () => { R(1, 7, 14, 8, '#7a7a8a'); for (let i = 0; i < 3; i++) R(2 + i * 4, 4 + i, 2, 4 - i, '#5a5a6a'); R(12, 1, 2, 7, '#5a5a6a'); disc(13, 0, 1, '#aaa'); R(3, 10, 2, 2, '#f8d040'); R(7, 10, 2, 2, '#f8d040'); R(11, 10, 2, 2, '#f8d040'); },
    house: () => { R(3, 7, 10, 8, '#e8d0a8'); for (let i = 0; i < 5; i++) R(3 + i, 7 - i, 10 - i * 2, 1, '#c84a3a'); R(7, 10, 2, 5, '#6a4a2a'); R(4, 9, 2, 2, '#7ab8e8'); R(10, 9, 2, 2, '#7ab8e8'); },
    shack: () => { R(2, 8, 12, 7, '#8a7a5a'); R(1, 6, 14, 2, '#6a6a7a'); R(4, 10, 3, 5, '#3a2a1a'); R(9, 10, 3, 2, '#c8b870'); R(12, 4, 1, 3, '#6a6a7a'); },
    building: () => { R(4, 1, 8, 14, '#5a7ab8'); for (let y = 2; y < 14; y += 3) for (let x = 5; x < 11; x += 3) R(x, y, 2, 2, '#f8e880'); },
    bank: () => { for (let i = 0; i < 4; i++) R(2 + i * 3.5, 6, 2, 7, '#e8e8e8'); R(1, 13, 14, 2, '#c8c8c8'); for (let i = 0; i < 4; i++) R(1 + i * 2, 5 - i, 14 - i * 4, 1, '#d8d8d8'); disc(8, 3, 1, '#f0c020'); },
    tower: () => { R(5, 0, 6, 16, '#8ab8e8'); R(7, 0, 2, 1, '#e83a3a'); for (let y = 2; y < 15; y += 2) R(6, y, 4, 1, '#f8f8ff'); },
    mall: () => { R(1, 5, 14, 10, '#e8a0c0'); R(1, 4, 14, 2, '#c84a8a'); R(6, 10, 4, 5, '#7ab8e8'); R(2, 7, 3, 2, '#fff'); R(11, 7, 3, 2, '#fff'); },
    yen: () => { disc(8, 8, 6, '#3a3a3a'); R(5, 4, 2, 3, '#f0c020'); R(9, 4, 2, 3, '#f0c020'); R(7, 6, 2, 7, '#f0c020'); R(5, 8, 6, 1, '#f0c020'); R(5, 10, 6, 1, '#f0c020'); },
    skull: () => { disc(8, 7, 5, '#e8e8e8'); R(5, 11, 6, 3, '#e8e8e8'); R(5, 6, 2, 2, K); R(9, 6, 2, 2, K); R(6, 12, 1, 2, K); R(9, 12, 1, 2, K); },
    paper: () => { R(3, 1, 10, 14, '#f8f4e8'); for (let y = 4; y < 12; y += 2) R(5, y, 6, 1, '#8a8a8a'); disc(10, 12, 2, '#e83a3a'); },
    clock: () => { R(4, 4, 8, 12, '#a89070'); disc(8, 6, 4, '#f8f4e8'); R(8, 3, 1, 3, K); R(8, 6, 2, 1, K); R(6, 0, 4, 2, '#8a6a4a'); },
    dice: () => { R(2, 2, 12, 12, '#f8f8f8'); R(4, 4, 2, 2, K); R(7, 7, 2, 2, K); R(10, 10, 2, 2, K); },
    dice2: () => { R(1, 4, 8, 8, '#f8f8f8'); R(7, 1, 8, 8, '#e8e0f8'); R(3, 6, 1, 1, K); R(6, 9, 1, 1, K); R(9, 3, 1, 1, K); R(12, 6, 1, 1, K); R(9, 6, 1, 1, K); R(12, 3, 1, 1, K); },
    scale: () => { R(7, 2, 2, 12, '#8a7a5a'); R(2, 3, 12, 1, '#8a7a5a'); disc(3, 8, 2, '#f0c020'); disc(13, 8, 2, '#f0c020'); R(4, 14, 8, 2, '#8a7a5a'); },
    token: () => { disc(8, 8, 6, '#2aa88a'); disc(8, 8, 4, '#6ad8b8'); R(5, 7, 6, 2, '#fff'); R(7, 5, 2, 6, '#fff'); },
    magnet: () => { R(2, 2, 4, 10, '#e83a3a'); R(10, 2, 4, 10, '#3a6ae8'); R(2, 10, 12, 4, '#8a8a9a'); R(2, 2, 4, 2, '#f0f0f0'); R(10, 2, 4, 2, '#f0f0f0'); },
    map: () => { R(1, 3, 14, 10, '#e8d8a0'); R(5, 3, 1, 10, '#c8b870'); R(10, 3, 1, 10, '#c8b870'); R(2, 6, 3, 3, '#7ac87a'); R(11, 8, 3, 3, '#7ab8e8'); },
    broom: () => { for (let i = 0; i < 9; i++) R(4 + i, 1 + i, 1, 1, '#8a5a2a'); for (let i = 0; i < 6; i++) R(9 + i * .5, 9 + i, 6 - i * .5, 1, '#e8c860'); },
    flag: () => { R(3, 1, 1, 14, '#5a5a5a'); R(4, 2, 9, 6, '#f8f8f8'); disc(8, 5, 2, '#e83a3a'); },
    hand: () => { R(4, 6, 8, 8, '#f0c49c'); for (let i = 0; i < 4; i++) R(4 + i * 2, 2, 1, 4, '#f0c49c'); R(12, 7, 2, 4, '#f0c49c'); },
    trash: () => { R(3, 4, 10, 11, '#6a6a6a'); R(2, 3, 12, 2, '#8a8a8a'); R(6, 1, 4, 2, '#8a8a8a'); for (const x of [5, 8, 11]) R(x, 6, 1, 7, '#4a4a4a'); R(1, 12, 2, 2, '#8a7a3a'); R(13, 10, 2, 3, '#5a8a3a'); },
    wash: () => { R(2, 3, 12, 12, '#d8d8e0'); disc(8, 9, 4, '#4a8ae8'); disc(8, 9, 2, '#9ad0ff'); R(3, 4, 3, 1, '#4a4a5a'); },
  };
  const cache = new Map();
  function icon(key){
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement('canvas'); c.width = c.height = 16; g = c.getContext('2d');
    (ICONS[key] || ICONS.dice)();
    const id = g.getImageData(0, 0, 16, 16), d = id.data, out = new Uint8ClampedArray(d);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){ const i = (y * 16 + x) * 4; if (d[i + 3]) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < 16 && yy < 16 && d[(yy * 16 + xx) * 4 + 3]){ out[i] = 26; out[i + 1] = 24; out[i + 2] = 40; out[i + 3] = 255; break; } } }
    g.putImageData(new ImageData(out, 16, 16), 0, 0);
    const url = c.toDataURL(); cache.set(key, url); return url;
  }
  /* 街のスカイライン（192×48）：施設が増えるとビルが建ち、汚染でスモッグ */
  function skyline(ctx, S, t){
    g = ctx; const W = 192, H = 48;
    const night = S.round >= 4;
    const top = night ? ['#141832', '#2a2a5a'] : S.round === 3 ? ['#e8784a', '#f8c080'] : ['#5aa8e8', '#a8d8f8'];
    for (let i = 0; i < 6; i++) R(0, i * 6, W, 7, mix(top[0], top[1], i / 5));
    if (night) for (let i = 0; i < 20; i++){ const tw = (Math.sin(t * 2 + i) + 1) / 2; R(rr(i) * W, rr(i + 5) * 24, 1, 1, `rgba(255,255,230,${.3 + tw * .7})`); }
    else disc(S.round === 3 ? 160 : 170, S.round === 3 ? 24 : 10, 5, '#fff0a0');
    // 遠くのビル
    for (let i = 0; i < 16; i++){ const h = 8 + rr(i + 30) * 14; R(i * 12, H - 8 - h, 11, h + 8, night ? '#1e2240' : '#7a98b8'); }
    // 自分の施設
    const list = S.city;
    const n = Math.max(list.length, 1), bw = Math.floor(W / Math.max(10, S.cap));
    list.forEach((x, i) => {
      const d = CARDS[x.id], col = (CATS[d.cat] || CATS.SPECIAL).c;
      const bx = 4 + i * bw;
      if (x.id === 'pollution'){ R(bx + 1, H - 8, bw - 2, 4, '#5a5a4a'); R(bx + 3, H - 10, bw - 6, 2, '#4a4a3a'); return; }
      if (x.id === 'notice'){ R(bx + 2, H - 14, bw - 4, 8, '#f8f4e8'); R(bx + 3, H - 12, bw - 6, 1, '#e83a3a'); return; }
      const h = 10 + (d.rar === 'SR' ? 18 : d.rar === 'R' ? 12 : 6) + (x.u % 3) * 2;
      R(bx + 1, H - 6 - h, bw - 2, h, col);
      R(bx + 1, H - 6 - h, bw - 2, 1, shade(col, .3));
      for (let y = H - 4 - h; y < H - 8; y += 3) for (let xx = bx + 3; xx < bx + bw - 3; xx += 3){ const lit = night ? rr(x.u * 7 + y + xx) > .35 : rr(x.u + y) > .7; R(xx, y, 1, 1, lit ? '#fff4a0' : shade(col, -.3)); }
    });
    R(0, H - 6, W, 6, night ? '#2a2a3a' : '#5a5a6a'); for (let x = (t * 20) % 12; x < W; x += 12) R(x, H - 3, 6, 1, '#e8e8a0');
    const pol = list.filter(x => x.id === 'pollution').length;
    if (pol){ ctx.fillStyle = `rgba(110,100,70,${Math.min(.55, pol * .09)})`; ctx.fillRect(0, 0, W, H); for (let i = 0; i < pol * 3; i++){ const p = (t * .2 + rr(i)) % 1; R((rr(i + 9) * W + t * 6) % W, 30 - p * 30, 6, 3, 'rgba(90,85,60,.35)'); } }
  }
  const rr = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  function mix(a, b, t){ const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const m = s => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t); return `rgb(${m(16)},${m(8)},${m(0)})`; }
  function shade(h, k){ const n = parseInt(h.slice(1), 16); let r = n >> 16, gg = n >> 8 & 255, b = n & 255; const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + [f(r), f(gg), f(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  return {icon, skyline};
})();

const Sound = (() => {
  let ac = null, master, bgmG, seG, noiseBuf, bgmOn = true, seOn = true, track = 0, timer = 0, step = 0, nextT = 0;
  function init(){
    if (ac){ if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination);
    bgmG = ac.createGain(); bgmG.gain.value = .25; bgmG.connect(master); seG = ac.createGain(); seG.gain.value = .55; seG.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function tone(dest, type, f, t, dur, vol, f2){ const o = ac.createOscillator(), gn = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(gn); gn.connect(dest); o.start(t); o.stop(t + dur + .02); }
  function noise(dest, t, dur, vol, hp = 1000){ const s = ac.createBufferSource(); s.buffer = noiseBuf; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; const gn = ac.createGain(); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(gn); gn.connect(dest); s.start(t, Math.random() * .5); s.stop(t + dur + .02); }
  function se(name, k = 0){
    if (!ac || !seOn) return; const t = ac.currentTime + .01, D = seG;
    switch (name){
      case 'click': tone(D, 'square', 900, t, .03, .12); break;
      case 'roll': for (let i = 0; i < 6; i++) noise(D, t + i * .05, .04, .2, 3000); break;
      case 'land': tone(D, 'square', 220, t, .08, .25, 110); break;
      case 'fire': tone(D, 'square', hz(64 + Math.min(k, 24)), t, .09, .16); tone(D, 'square', hz(71 + Math.min(k, 24)), t + .04, .08, .1); break;
      case 'coin': tone(D, 'square', hz(83 + Math.min(k, 12)), t, .05, .12); tone(D, 'square', hz(88 + Math.min(k, 12)), t + .05, .12, .12); break;
      case 'miss': tone(D, 'triangle', 200, t, .12, .2, 120); break;
      case 'pollute': noise(D, t, .25, .25, 300); tone(D, 'sawtooth', 90, t, .2, .08); break;
      case 'zap': noise(D, t, .3, .3, 4000); tone(D, 'sawtooth', 1200, t, .2, .06, 200); break;
      case 'chip': [76, 79, 84, 88].forEach((m, i) => tone(D, 'square', hz(m), t + i * .06, .1, .15)); break;
      case 'place': tone(D, 'square', hz(60), t, .08, .2); tone(D, 'square', hz(67), t + .08, .12, .2); break;
      case 'destroy': noise(D, t, .35, .35, 200); tone(D, 'square', 160, t, .3, .2, 50); break;
      case 'tax': [72, 67, 64, 60].forEach((m, i) => tone(D, 'square', hz(m), t + i * .08, .1, .15)); break;
      case 'clear': [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => tone(D, 'square', hz(m), t + i * .1, .16, .2)); break;
      case 'over': [67, 63, 60, 55].forEach((m, i) => tone(D, 'triangle', hz(m), t + i * .18, .3, .3)); break;
      case 'buy': tone(D, 'square', hz(79), t, .06, .15); tone(D, 'square', hz(91), t + .06, .1, .15); break;
    }
  }
  // BGM：ラウンドが進むほどテンポアップ（オリジナルの短いループ）
  const MEL = [72, 0, 76, 0, 79, 76, 0, 74, 72, 0, 69, 0, 67, 0, 0, 0, 69, 0, 72, 0, 76, 74, 0, 72, 74, 0, 79, 0, 76, 0, 0, 0];
  const BASS = [48, 0, 55, 0, 48, 0, 55, 0, 45, 0, 52, 0, 45, 0, 52, 0, 41, 0, 48, 0, 41, 0, 48, 0, 43, 0, 50, 0, 43, 0, 47, 0];
  function sched(){
    if (!ac || !track) return; const bpm = 96 + track * 10, sp = 60 / bpm / 2;
    while (nextT < ac.currentTime + .15){
      const i = step % 32, t = nextT;
      if (MEL[i]) tone(bgmG, 'square', hz(MEL[i] + (track >= 4 ? -3 : 0)), t, sp * .8, .07);
      if (BASS[i]) tone(bgmG, 'triangle', hz(BASS[i] + (track >= 4 ? -3 : 0)), t, sp * 1.6, .3);
      if (i % 4 === 0) tone(bgmG, 'sine', 140, t, .1, track >= 3 ? .4 : .2, 40);
      if (i % 2 === 1) noise(bgmG, t, .03, .06, 7000);
      nextT += sp; step++;
    }
  }
  function bgm(n){ if (!ac) return; if (!bgmOn || !n){ track = 0; clearInterval(timer); timer = 0; return; } if (track === n) return; track = n; step = 0; nextT = ac.currentTime + .1; if (!timer) timer = setInterval(sched, 30); }
  function setOpts(o){ if ('bgm' in o){ bgmOn = o.bgm; if (!bgmOn) bgm(0); } if ('se' in o) seOn = o.se; }
  return {init, se, bgm, setOpts};
})();
