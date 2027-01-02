(function (global) {
  'use strict';

  var K = global.VoxelDerbyKernel;
  var Jk = global.JockeyPlugin;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // 7能力 × 騎手バフ受け皿 × 疲労・3カ月休み明けデバフ の物理ステップ計算
  function createRunners(playerHorse, race, allJockeys) {
    var st = K.getState();
    var cfg = global.GAME_BALANCE_CONFIG.race;
    var tc = global.GAME_BALANCE_CONFIG.temperAndJockey;

    var runners = [];

    // 1番枠にプレイヤーの馬、2〜8番枠にライバル馬を自動生成
    var playerJockey = K.getById('jockeys', playerHorse.jockeyId) || allJockeys[0];
    var entries = [{ horse: playerHorse, jockey: playerJockey, isPlayer: true }];

    var rivalNames = ['アークブレイズ','シルフィード','ディープインパクト号','サンダーストーム','ロイヤルスター','エメラルドウィンド','クリムゾンロード'];
    var coats = ['鹿毛','黒鹿毛','栗毛','芦毛','青毛','尾花栗毛','白毛'];
    var patterns = ['solid','dapple','tobiano','blaze','roan_frost','lightning','stardust'];
    var styles = ['escape','front','stalker','closer'];

    var baseLevel = race.category === 'original' ? 84 : (race.grade === 'GI' ? 78 : 66);

    for (var i = 0; i < 7; i++) {
      var rStat = function () { return clamp(baseLevel + Math.round((Math.random() * 2 - 1) * 10), 45, 96); };
      entries.push({
        isPlayer: false,
        jockey: allJockeys[(i + 2) % allJockeys.length],
        horse: {
          id: 'rival_' + i,
          name: rivalNames[i],
          sex: i % 2 === 0 ? 'male' : 'female',
          coat: coats[i % coats.length],
          pattern: patterns[i % patterns.length],
          faceMark: 'stripe',
          style: styles[i % styles.length],
          fatigue: Math.floor(Math.random() * 15),
          lastRaceMonthIndex: st ? (st.monthIndex - 1) : 0,
          stats: {
            stamina: rStat(), speed: rStat(), burst: rStat(),
            guts: rStat(), temper: rStat(), growth: 70, libido: 70
          }
        }
      });
    }

    entries.forEach(function (ent, idx) {
      var h = ent.horse;
      var j = ent.jockey;
      var s = h.stats;

      // 騎手バフの受け皿（馬の素直さ × 騎手相性）
      var rec = Jk.evaluateBuffReceptivity(h, j).receptivity;

      // 疲労度デバフ（レース中のみ適用）
      var fatPenalty = clamp((h.fatigue || 0) / 100, 0, 1) * cfg.fatiguePenaltyMax;

      // 3カ月以上のレース間隔デバフ（鉄砲得意の騎手 layoffGuard で軽減・無効化）
      var isLayoff = (h.lastRaceMonthIndex !== null && st && (st.monthIndex - h.lastRaceMonthIndex) >= cfg.layoffMonthsThreshold);
      var layoffPenalty = isLayoff ? cfg.layoffPenalty * (1 - (j.layoffGuard || 0)) : 0;

      // 気性制御＆掛かり判定
      var cCtrl = tc.wHorse * (s.temper / 100) + tc.wJockey * (j.calmControl || 0.8);
      var dWild = Math.max(0, tc.calmThreshold - cCtrl);
      var pKeen = clamp(dWild * tc.keenProbScale, 0, tc.keenProbMax);
      var willKeen = Math.random() < pKeen;

      // 名手ボーナス（気性難×名手×掛かり回避）
      var wildBonus = (!willKeen && s.temper < tc.wildBonusTemperMax && (j.calmControl || 0) >= tc.wildBonusJockeyMin)
        ? (1 + tc.kWildBonus * rec) : 1.0;

      var vMax0 = (cfg.vBase + cfg.kSpd * (s.speed / 100)) * (1 - fatPenalty - layoffPenalty) * wildBonus;
      var eMax = cfg.eBase + cfg.kSta * s.stamina;

      runners.push({
        num: idx + 1,
        isPlayer: ent.isPlayer,
        horse: h,
        jockey: j,
        receptivity: rec,
        vMax0: vMax0,
        eMax: eMax,
        e: eMax,
        traveled: 0,
        speed: 0,
        lane: -9.5 + idx * 2.7,
        targetLane: -9.5 + idx * 2.7,
        willKeen: willKeen,
        finished: false,
        finishTime: 0,
        phase: idx * 0.9,
        meshRig: null
      });
    });

    return runners;
  }

  function stepRunners(runners, dt, elapsed, raceDist, getSlopeAtS) {
    var cfg = global.GAME_BALANCE_CONFIG.race;
    var tc = global.GAME_BALANCE_CONFIG.temperAndJockey;

    for (var i = 0; i < runners.length; i++) {
      var r = runners[i];
      var dRem = Math.max(0, raceDist - r.traveled);
      var isSpurt = dRem <= 600;
      var isKeen = r.willKeen && r.traveled >= 150 && dRem > 750;

      var paceMult = isSpurt ? 1.0 : (cfg.phasePace[r.horse.style] || 0.88) * (isKeen ? 1.04 : 1.0);
      var slope = getSlopeAtS ? getSlopeAtS(r.traveled) : 0;
      var mSlope = 1 - cfg.kSlopeSpd * Math.max(0, slope * 100);

      var rE = r.e / r.eMax;
      var pFatigue = (rE < cfg.tireThreshold) ? cfg.kFatigue * (1 - rE / cfg.tireThreshold) : 0;
      var mFatigue = 1 - pFatigue;

      // 残り300mの併せ馬＆勝負根性バフ
      var mGuts = 1.0;
      if (dRem <= cfg.gutsZoneM) {
        var nGuts = r.horse.stats.guts / 100;
        mFatigue = 1 - pFatigue * (1 - cfg.kGutsSave * nGuts);
        var inDuel = false;
        for (var k = 0; k < runners.length; k++) {
          if (i !== k && Math.abs(r.traveled - runners[k].traveled) <= cfg.duelRangeM) {
            inDuel = true; break;
          }
        }
        var ratio = Math.max(0, 1 - dRem / cfg.gutsZoneM);
        mGuts = 1 + (cfg.kGutsSolo + (inDuel ? cfg.kGutsDuel : 0)) * nGuts * ratio;
      }

      // 騎手バフは受け皿（receptivity）を通して反映
      var jSpurt = isSpurt ? (1 + ((r.jockey.spurtPower || 1.0) - 1) * r.receptivity) : 1.0;
      var vTarget = r.vMax0 * paceMult * mSlope * mFatigue * mGuts * jSpurt;

      // ゴール後は緩やかに減速（行き止まりなし）
      if (r.finished) vTarget = 12.0;

      // 瞬発力による加速
      var burstAccel = 2.6 + (r.horse.stats.burst / 100) * 2.4;
      r.speed += (vTarget - r.speed) * Math.min(1, dt * (isSpurt ? burstAccel * 0.65 : 2.5));
      r.traveled += r.speed * dt * 2.15; // 視覚的テンポ調整

      // スタミナ消費
      var mKeenDrain = isKeen ? (1 + tc.keenDrainBase) : 1.0;
      var drain = cfg.rDrainBase * Math.pow(Math.max(0.5, r.speed / cfg.vRef), cfg.drainSpeedExp) *
                  (1 + cfg.kSlopeSta * Math.max(0, slope * 100)) * mKeenDrain *
                  (1 - cfg.kJockeySave * (r.jockey.staminaSave || 0.8));
      r.e = Math.max(0, r.e - drain * dt);

      // 直線で外へバラける
      if (dRem <= 450 && !r.finished) {
        r.targetLane = -10 + r.num * 2.6;
      }
      r.lane += (r.targetLane - r.lane) * Math.min(1, dt * 1.2);

      if (!r.finished && r.traveled >= raceDist) {
        r.finished = true;
        r.finishTime = elapsed;
      }
    }
  }

  // レース後処理：メンタル（気性・勝負根性）のみ成長＋疲労蓄積＋賞金＆目標達成判定
  function applyPostRaceEffects(playerHorse, rank, race) {
    var st = K.getState();
    if (!st) return {};

    // レースではメンタル以外の能力は伸びない
    var mentalGain = rank <= 3 ? 2 : 1;
    playerHorse.stats.guts = Math.min(99, playerHorse.stats.guts + mentalGain);
    playerHorse.stats.temper = Math.min(99, playerHorse.stats.temper + (rank === 1 ? 2 : 1));

    // 疲労度と最終出走月を更新
    playerHorse.fatigue = Math.min(100, (playerHorse.fatigue || 0) + 38);
    playerHorse.lastRaceMonthIndex = st.monthIndex;
    playerHorse.plannedRaceId = null;

    var prizeShare = [1.0, 0.4, 0.25, 0.15, 0.1][rank - 1] || 0;
    var earned = Math.round((race.prize || 10000) * prizeShare);
    st.funds += earned;

    var unlockedNewTrainer = false;
    var achievedGoal = false;

    if (rank === 1) {
      if (race.grade === 'GI') {
        st.g1Wins += 1;
        unlockedNewTrainer = true;
      }
      if (race.isGoalTarget) {
        st.originalRaceWon = true;
        achievedGoal = true;
      }
    }

    K.saveGame();
    K.emit('raceFinished', { horse: playerHorse, rank: rank, race: race, earned: earned });
    return { earned: earned, unlockedNewTrainer: unlockedNewTrainer, achievedGoal: achievedGoal };
  }

  global.RacePhysics = {
    createRunners: createRunners,
    stepRunners: stepRunners,
    applyPostRaceEffects: applyPostRaceEffects
  };
})(window);
