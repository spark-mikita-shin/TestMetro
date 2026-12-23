'use strict';
/* =========================================================
   バランス調整用の設定（ここを書き換えるだけで調整できます）
   ========================================================= */
const CONFIG = {
  taxTable: [10, 30, 80, 200, 500],   // 各ラウンドの基礎納税額
  rarityByDie: {1: 'C', 2: 'C', 3: 'C', 4: 'R', 5: 'R', 6: 'SR'}, // レア度抽選（1d6）
  startMoney: 5,
  cityCapacity: 10,                   // 初期の街の枠
  debtTaxUp: 0.3,                     // 借金時の次回納税倍率アップ
  maxDebt: 1,                         // 借金できる回数
  chipRate: 3, chipValue: 20,         // チップ自動換金（3枚→20金）
  batteryCarry: 10,                   // バッテリー銀行での電気持ち越し上限
  pollutionOverflowPenalty: 5,        // 枠がいっぱいで汚染があふれたときの罰金
  shopShow: 3,                        // ショップに並ぶ数
  roundsPerGame: 5, turnsPerRound: 3,
};
if (typeof module !== 'undefined') module.exports = CONFIG;
