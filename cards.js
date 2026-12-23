'use strict';
/* =========================================================
   カードデータ（全50枚：ドラフト44枚＋ショップ6枚）
   dice: 発動出目 / [-1]=常時・ターン終了など / [0]=自分で使う（アクティブ）
   timing: PASSIVE / PRODUCE / OVERCLOCK / CONVERT / END_OF_TURN / TAX_PHASE / DICE / PLACE
   ========================================================= */
const CATS = {
  MEAT: {n: '肉', c: '#c8503a'}, ELECTRIC: {n: '電気', c: '#e8b820'}, GAMBLE: {n: 'ギャンブル', c: '#a04ac8'},
  POLLUTION: {n: '汚染', c: '#6a7a5a'}, REAL_ESTATE: {n: '不動産', c: '#3a7ac8'}, DEBT: {n: '借金', c: '#3a3a3a'},
  DICE: {n: 'ダイス', c: '#2aa88a'}, SHOP: {n: 'ショップ', c: '#d87a2a'}, SPECIAL: {n: '特殊', c: '#888'},
};
const CARD_LIST = [
  // ---------- 肉 ----------
  {id: 'meat_ranch', name: '牧場', cat: 'MEAT', rar: 'C', dice: [1, 2], timing: 'PRODUCE', ic: 'cow', desc: '肉+3'},
  {id: 'meat_chicken', name: '養鶏場', cat: 'MEAT', rar: 'C', dice: [3, 4], timing: 'PRODUCE', ic: 'chicken', desc: '肉+3'},
  {id: 'meat_butcher', name: '精肉加工所', cat: 'MEAT', rar: 'C', dice: [0], timing: 'CONVERT', ic: 'knife', desc: '【使う】好きな数の肉を売る（1肉＝2金＋売値ボーナス）'},
  {id: 'meat_yatai', name: '焼き鳥屋台', cat: 'MEAT', rar: 'C', dice: [2, 5], timing: 'CONVERT', ic: 'skewer', desc: '肉を最大3つ使い、1つにつき3金（＋売値ボーナス）'},
  {id: 'meat_aging', name: '熟成庫', cat: 'MEAT', rar: 'R', dice: [-1], timing: 'END_OF_TURN', ic: 'fridge', desc: 'ターン終了時、肉が25%増える（切り上げ・最大+40）'},
  {id: 'meat_steak', name: 'ステーキハウス', cat: 'MEAT', rar: 'R', dice: [4, 5, 6], timing: 'CONVERT', ic: 'steak', desc: '肉を最大6つ使い、1つにつき4金（＋売値ボーナス）'},
  {id: 'meat_wagyu', name: '和牛ブランド', cat: 'MEAT', rar: 'R', dice: [-1], timing: 'PASSIVE', ic: 'crown', desc: '肉の売値＋1（重ねがけ可）'},
  {id: 'meat_king', name: '肉の王国', cat: 'MEAT', rar: 'SR', dice: [-1], timing: 'PASSIVE', ic: 'crown', desc: '施設が作る肉が2倍'},
  {id: 'meat_bbq', name: '闇バーベキュー', cat: 'MEAT', rar: 'SR', dice: [-1], timing: 'TAX_PHASE', ic: 'fire', desc: '納税の直前、好きな数の肉を1つ6金（＋売値ボーナス）で売れる'},

  // ---------- 電気 ----------
  {id: 'elec_solar', name: 'ソーラーパネル', cat: 'ELECTRIC', rar: 'C', dice: [1, 2, 3], timing: 'PRODUCE', ic: 'solar', desc: '電気+3'},
  {id: 'elec_wind', name: '風力発電', cat: 'ELECTRIC', rar: 'C', dice: [4, 5, 6], timing: 'PRODUCE', ic: 'wind', desc: '電気+3'},
  {id: 'elec_coal', name: '石炭火力', cat: 'ELECTRIC', rar: 'C', dice: [2, 4, 6], timing: 'PRODUCE', ic: 'chimney', desc: '電気+6、汚染+1'},
  {id: 'elec_factory', name: '自動化工場', cat: 'ELECTRIC', rar: 'C', dice: [3, 4, 5], timing: 'CONVERT', ic: 'gear', desc: '電気を3使い、8金'},
  {id: 'elec_grid', name: '高圧送電網', cat: 'ELECTRIC', rar: 'R', dice: [0], timing: 'OVERCLOCK', ic: 'bolt', desc: '【使う】電気3で、施設1つをもう一度発動（1ターン2回まで）'},
  {id: 'elec_battery', name: 'バッテリー銀行', cat: 'ELECTRIC', rar: 'R', dice: [-1], timing: 'PASSIVE', ic: 'battery', desc: '電気を10まで次のターンに持ち越せる'},
  {id: 'elec_extra', name: '予備発電機', cat: 'ELECTRIC', rar: 'R', dice: [0], timing: 'OVERCLOCK', ic: 'dice', desc: '【使う】電気4で、追加のダイスを1個振る（1ターン1回）'},
  {id: 'elec_dc', name: 'データセンター', cat: 'ELECTRIC', rar: 'R', dice: [-1], timing: 'END_OF_TURN', ic: 'server', desc: 'ターン終了時、残った電気1につき3金（放電の前）'},
  {id: 'elec_nuclear', name: '原子力発電所', cat: 'ELECTRIC', rar: 'SR', dice: [1, 2, 3, 4, 5, 6], timing: 'PRODUCE', ic: 'atom', desc: '毎ターン電気+8。出目1なら汚染+2'},
  {id: 'elec_linear', name: '超電導リニア', cat: 'ELECTRIC', rar: 'SR', dice: [0], timing: 'OVERCLOCK', ic: 'train', desc: '【使う】電気6で、このターン発動した施設をすべてもう一度発動（1ターン1回）'},

  // ---------- ギャンブル ----------
  {id: 'gam_pachinko', name: 'パチンコ店', cat: 'GAMBLE', rar: 'C', dice: [1, 6], timing: 'PRODUCE', ic: 'slot', desc: '50%で8金。はずれはチップ+1'},
  {id: 'gam_lottery', name: '宝くじ売り場', cat: 'GAMBLE', rar: 'C', dice: [3], timing: 'PRODUCE', ic: 'ticket', desc: '1/3で40金。はずれはチップ+1'},
  {id: 'gam_horse', name: '競馬場', cat: 'GAMBLE', rar: 'R', dice: [2, 5], timing: 'PRODUCE', ic: 'horse', desc: '所持金を最大20賭ける。50%で2倍、はずれはチップ+1'},
  {id: 'gam_casino', name: 'カジノ', cat: 'GAMBLE', rar: 'R', dice: [6], timing: 'PRODUCE', ic: 'chip', desc: '所持金の半分（最大100）を賭ける。50%で2倍、はずれはチップ+2'},
  {id: 'gam_exchange', name: 'チップ交換所', cat: 'GAMBLE', rar: 'R', dice: [-1], timing: 'PASSIVE', ic: 'coin', desc: 'チップの換金が3枚→35金になる'},
  {id: 'gam_vegas', name: '不夜城', cat: 'GAMBLE', rar: 'SR', dice: [-1], timing: 'END_OF_TURN', ic: 'neon', desc: 'ターン終了時、チップ+1。ギャンブル施設1つにつき5金'},

  // ---------- 汚染 ----------
  {id: 'pol_dump', name: 'ゴミ処理場', cat: 'POLLUTION', rar: 'C', dice: [2, 3], timing: 'CONVERT', ic: 'truck', desc: '汚染を1つ取りのぞき、6金'},
  {id: 'pol_chem', name: '化学工場', cat: 'POLLUTION', rar: 'C', dice: [4, 5], timing: 'PRODUCE', ic: 'flask', desc: '7金、汚染+1'},
  {id: 'pol_trashpower', name: 'ゴミ発電所', cat: 'POLLUTION', rar: 'R', dice: [1, 6], timing: 'PRODUCE', ic: 'chimney', desc: '汚染1つにつき電気+3（最低+2）'},
  {id: 'pol_demolish', name: '解体処理場', cat: 'POLLUTION', rar: 'R', dice: [0], timing: 'CONVERT', ic: 'hammer', desc: '【使う】汚染を1つ壊して10金、または施設を1つ壊して4金（1ターン1回）'},
  {id: 'pol_kombinat', name: '巨大コンビナート', cat: 'POLLUTION', rar: 'SR', dice: [3, 4, 5, 6], timing: 'PRODUCE', ic: 'factory', desc: '25金、汚染+1'},

  // ---------- 不動産 ----------
  {id: 're_apart', name: 'アパート', cat: 'REAL_ESTATE', rar: 'C', dice: [1, 4], timing: 'PRODUCE', ic: 'house', desc: '2金＋不動産1枚につき+2金'},
  {id: 're_slum', name: 'スラム街', cat: 'REAL_ESTATE', rar: 'C', dice: [-1], timing: 'END_OF_TURN', ic: 'shack', desc: 'ターン終了時、2金＋汚染1つにつき+2金'},
  {id: 're_office', name: 'オフィスビル', cat: 'REAL_ESTATE', rar: 'R', dice: [3, 5], timing: 'PRODUCE', ic: 'building', desc: '4金＋不動産1枚につき+3金'},
  {id: 're_bank', name: '地方銀行', cat: 'REAL_ESTATE', rar: 'R', dice: [-1], timing: 'END_OF_TURN', ic: 'bank', desc: 'ターン終了時、所持金の10%の利子（最大40）'},
  {id: 're_tower', name: 'タワーマンション', cat: 'REAL_ESTATE', rar: 'SR', dice: [1, 3, 5], timing: 'PRODUCE', ic: 'tower', desc: '不動産1枚につき8金'},
  {id: 're_mall', name: '巨大モール', cat: 'REAL_ESTATE', rar: 'SR', dice: [2, 4, 6], timing: 'PRODUCE', ic: 'mall', desc: '15金。肉・電気・汚染の施設がそろっていれば2倍'},

  // ---------- 借金 ----------
  {id: 'debt_loan', name: '消費者金融', cat: 'DEBT', rar: 'C', dice: [6], timing: 'PRODUCE', ic: 'yen', desc: '置いたとき20金、次の納税+10%。出目6で3金'},
  {id: 'debt_dark', name: '闇金融', cat: 'DEBT', rar: 'R', dice: [-1], timing: 'PASSIVE', ic: 'skull', desc: '置いたとき15金。借金できる回数+1'},
  {id: 'debt_bankrupt', name: '計画倒産', cat: 'DEBT', rar: 'SR', dice: [-1], timing: 'TAX_PHASE', ic: 'paper', desc: '納税のとき1回だけ、納税額を半分にする（使うと消える）'},

  // ---------- ダイス ----------
  {id: 'dice_clock', name: '時計塔', cat: 'DICE', rar: 'C', dice: [0], timing: 'DICE', ic: 'clock', desc: '【使う】出目を±1できる（1ターン1回）'},
  {id: 'dice_cheat', name: 'イカサマダイス', cat: 'DICE', rar: 'R', dice: [0], timing: 'DICE', ic: 'dice', desc: '【使う】ダイスを振り直せる（1ターン1回）'},
  {id: 'dice_level', name: '平準化装置', cat: 'DICE', rar: 'R', dice: [0], timing: 'DICE', ic: 'scale', desc: '【使う】ダイスを振らずに、出目を[3]と[4]の両方として確定できる'},
  {id: 'dice_magnet', name: 'マグネット工場', cat: 'DICE', rar: 'SR', dice: [0], timing: 'DICE', ic: 'magnet', desc: '【使う】出目を好きな数にできる（1ラウンド1回）'},
  {id: 'dice_double', name: 'ゾロ目工場', cat: 'DICE', rar: 'SR', dice: [-1], timing: 'PASSIVE', ic: 'dice2', desc: 'ダイスを2個振り、両方の出目で施設が発動する'},

  // ---------- ショップ専用（6枚） ----------
  {id: 'shop_token', name: '出目トークン×3', cat: 'SHOP', rar: 'SHOP', price: 10, use: true, ic: 'token', desc: '出目±1トークンを3つ得る'},
  {id: 'shop_expand', name: '区画整理', cat: 'SHOP', rar: 'SHOP', price: 20, use: true, ic: 'map', desc: '街の枠を+1する'},
  {id: 'shop_clean', name: '清掃業者', cat: 'SHOP', rar: 'SHOP', price: 8, use: true, ic: 'broom', desc: '汚染をすべて取りのぞく'},
  {id: 'shop_politic', name: '政治献金', cat: 'SHOP', rar: 'SHOP', price: 30, dice: [-1], timing: 'PASSIVE', ic: 'flag', desc: '【施設】納税額が15%安くなる（重ねがけ可）'},
  {id: 'shop_cold', name: '冷凍倉庫', cat: 'SHOP', rar: 'SHOP', price: 15, dice: [-1], timing: 'ROUND_END', ic: 'fridge', desc: '【施設】ラウンド終了時、肉10個ごとに肉+3'},
  {id: 'shop_insure', name: '借金保証人', cat: 'SHOP', rar: 'SHOP', price: 20, use: true, ic: 'hand', desc: '借金できる回数を+1する'},
];
const SPECIAL_CARDS = {
  pollution: {id: 'pollution', name: '汚染', cat: 'SPECIAL', rar: '', dice: [], ic: 'trash', desc: '枠をふさぐゴミ。解体処理場などで取りのぞける'},
  notice: {id: 'notice', name: '督促状', cat: 'DEBT', rar: '', dice: [], ic: 'paper', desc: '借金の取り立て。次の納税を払うまで枠をふさぐ（壊せない）'},
};
const CARDS = Object.fromEntries([...CARD_LIST, ...Object.values(SPECIAL_CARDS)].map(c => [c.id, c]));
const DRAFT_POOL = {C: [], R: [], SR: []};
CARD_LIST.filter(c => c.rar !== 'SHOP').forEach(c => DRAFT_POOL[c.rar].push(c.id));
const SHOP_LIST = CARD_LIST.filter(c => c.rar === 'SHOP').map(c => c.id);
if (typeof module !== 'undefined') module.exports = {CATS, CARD_LIST, CARDS, DRAFT_POOL, SHOP_LIST, SPECIAL_CARDS};
