(function (global) {
  'use strict';

  var GAME_BALANCE_CONFIG = {
    start: {
      year: 2027,
      month: 4,              // 4月スタート
      initialFunds: 10000,   // 単位：万円（1億円 = 10,000万円）
      maxStableAgeEntry: 2   // 2歳から入厩可能
    },
    // 能力値は内部計算専用（UIには一切数値を表示しない）
    stats: {
      min: 0,
      max: 100,
      starterMareRange: [28, 48] // 初期牝馬は低能力
    },
    race: {
      vBase: 16.80, kSpd: 3.20, vRef: 16.50,
      kCorner: 0.06, kSlopeSpd: 0.025, kSlopeSta: 0.18,
      phasePace: { escape: 0.92, front: 0.90, stalker: 0.88, closer: 0.86 },
      tSpurtMax: 4.2, tSpurtMin: 1.4, burstCurveExp: 1.15,
      eBase: 800, kSta: 18.0, rDrainBase: 13.0, drainSpeedExp: 2.2,
      kJockeySave: 0.18, tireThreshold: 0.15, kFatigue: 0.16,
      gutsZoneM: 300, duelRangeM: 3.5, duelWidthM: 4.5,
      kGutsSave: 0.50, kGutsSolo: 0.015, kGutsDuel: 0.045,
      // 疲労度＆3カ月以上の休み明けデバフ（レース上のみ適用）
      fatiguePenaltyMax: 0.12,
      layoffMonthsThreshold: 3,
      layoffPenalty: 0.08
    },
    temperAndJockey: {
      wHorse: 0.55, wJockey: 0.45, calmThreshold: 0.72,
      keenProbScale: 1.6, keenProbMax: 0.75,
      keenDrainBase: 0.25, keenDrainScale: 0.60,
      wildBonusTemperMax: 65, wildBonusJockeyMin: 0.80, kWildBonus: 0.03,
      springLibidoThreshold: 80, springLibidoPenalty: 0.06
    },
    breeding: {
      months: [4, 5],        // 4月・5月の2チャンス
      foalSaleMonth: 7,      // 7月のみ当歳馬購入可能
      soldOutRate: 0.22,     // 人気種牡馬の売り切れ発生率
      depositRate: 0.25,
      balanceRate: 0.75
    },
    storageKey: 'voxel_derby_save_v1'
  };

  global.GAME_BALANCE_CONFIG = GAME_BALANCE_CONFIG;
})(window);
