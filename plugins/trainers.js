(function (global) {
  'use strict';

  var K = global.VoxelDerbyKernel;

  // 調教師プラグイン（G1勝利数で開放／育成方針＆格上挑戦傾向）
  var TRAINERS = [
    {
      id: 'tr_suzuki', name: '鈴木 健一 調教師', unlockG1: 0,
      type: 'balance', typeLabel: 'バランス育成型', aggressive: false,
      desc: '開業当初から親交のあるベテラン。無理をさせず全能力をバランスよく伸ばす。',
      weights: { stamina: 1.0, speed: 1.0, burst: 1.0, guts: 1.0, temper: 1.0 }
    },
    {
      id: 'tr_hayakawa', name: '早川 龍二 調教師', unlockG1: 1,
      type: 'biased_speed', typeLabel: 'スピード特化（偏り型）', aggressive: true,
      desc: 'GI 1勝で開放。スピードと瞬発力を徹底的に鍛え、格上レースにも積極的に挑む。',
      weights: { stamina: 0.5, speed: 1.7, burst: 1.6, guts: 0.8, temper: 0.6 }
    },
    {
      id: 'tr_kurokawa', name: '黒川 宗一郎 調教師', unlockG1: 2,
      type: 'ignore_max', typeLabel: '効率特化（MAX無視型）', aggressive: false,
      desc: 'GI 2勝で開放。伸び切った能力への無駄な調教を省き、伸びしろのある項目だけを鍛える。',
      weights: { stamina: 1.1, speed: 1.1, burst: 1.1, guts: 1.1, temper: 1.1 }
    },
    {
      id: 'tr_ren', name: '蓮見 玲奈 調教師', unlockG1: 3,
      type: 'biased_stamina', typeLabel: '底力・大舞台（格上積極型）', aggressive: true,
      desc: 'GI 3勝で開放。スタミナと勝負根性を鍛え上げ、オリジナル大レース制覇へ導く名伯楽。',
      weights: { stamina: 1.6, speed: 1.0, burst: 1.1, guts: 1.6, temper: 1.2 }
    }
  ];

  TRAINERS.forEach(function (tr) { K.register('trainers', tr); });

  function getUnlockedTrainers() {
    var st = K.getState();
    var wins = st ? (st.g1Wins || 0) : 0;
    return K.getRegistry('trainers').filter(function (tr) { return tr.unlockG1 <= wins; });
  }

  // 2歳から入厩可能
  function enrollHorse(horseId, trainerId) {
    var st = K.getState();
    var h = st.ownedHorses.find(function (x) { return x.id === horseId; });
    var tr = K.getById('trainers', trainerId);
    if (!h || !tr) return { ok: false, message: '対象が見つかりません。' };
    if (h.age < 2) return { ok: false, message: '入厩は2歳から可能です（現在 ' + h.age + '歳）。' };
    if (tr.unlockG1 > st.g1Wins) return { ok: false, message: 'この調教師はGI ' + tr.unlockG1 + '勝で開放されます。' };

    h.role = 'active';
    h.trainerId = tr.id;
    if (!h.jockeyId) h.jockeyId = 'takahashi';
    pushTrainerMessage(tr.name, h.name + 'をお預かりしました。調教は私にお任せください。良い状態に仕上げてレースを提案します。');
    proposeNextRace(h);
    K.saveGame();
    return { ok: true, message: h.name + 'が' + tr.name + 'の厩舎へ入厩しました！' };
  }

  // 数値を見せない「厩務員コメント」生成（2歳以降、能力のヒントを自然な言葉で表現）
  function getGroomComments(horse) {
    if (horse.age < 2) {
      return ['まだ幼さが残りますが、元気に牧場を駆け回っています。2歳になれば素質が見えてくるでしょう。'];
    }
    var s = horse.stats;
    var lines = [];

    // スピード評
    if (s.speed >= 88) lines.push('追い切りの時計が破格です。天性のスピードを持っていますね。');
    else if (s.speed >= 72) lines.push('スピードの乗りは十分。上のクラスでも通用する脚があります。');
    else lines.push('スピードはこれからですが、地道に乗り込んで底上げしたいところです。');

    // スタミナ・瞬発力評
    if (s.stamina >= 86) lines.push('心肺機能が素晴らしい。長い距離でも最後までバテなさそうです。');
    else if (s.burst >= 86) lines.push('合図を出してからの反応が鋭いですね。一瞬のキレが武器になります。');

    // 気性・成長力・疲労評
    if (s.temper < 58) lines.push('少し気性が勝っていてチャカつく面があります。腕の良い騎手と組みたいですね。');
    else if (s.temper >= 82) lines.push('とても素直で扱いやすい性格です。騎手の指示を素直に受け入れてくれそうです。');

    if (horse.fatigue >= 50) lines.push('少し疲れが溜まっている様子です。無理は禁物かもしれません。');
    return lines;
  }

  function pushTrainerMessage(from, text) {
    var st = K.getState();
    if (!st) return;
    if (!st.trainerMessages) st.trainerMessages = [];
    st.trainerMessages.unshift({
      id: 'msg_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      dateLabel: st.year + '年' + st.month + '月',
      from: from,
      text: text
    });
    if (st.trainerMessages.length > 20) st.trainerMessages.pop();
  }

  // 調教師からのレース提案（個性により格上やオリジナルレースへ積極挑戦）
  function proposeNextRace(horse) {
    var st = K.getState();
    var tr = K.getById('trainers', horse.trainerId);
    if (!tr || !st) return;
    var races = K.getRegistry('races');
    if (!races.length) return;

    var upcoming = races.filter(function (r) {
      var diff = (r.month - st.month + 12) % 12;
      return diff >= 1 && diff <= 3;
    });
    var pool = upcoming.length ? upcoming : races;
    var picked = tr.aggressive
      ? (pool.find(function (r) { return r.category === 'original' || r.grade === 'GI'; }) || pool[0])
      : pool[Math.floor(Math.random() * pool.length)];

    horse.proposedRaceId = picked.id;
    horse.plannedRaceId = picked.id;
    pushTrainerMessage(tr.name, horse.name + 'の次走は「' + picked.name + '（' + picked.month + '月）」を提案します。ご希望があればお伝えください。');
  }

  // 馬主からの希望レース伝達（調教師の判断で通らない場合もあり、理由を通知）
  function requestDesiredRace(horseId, raceId) {
    var st = K.getState();
    var h = st.ownedHorses.find(function (x) { return x.id === horseId; });
    var tr = h ? K.getById('trainers', h.trainerId) : null;
    var race = K.getById('races', raceId);
    if (!h || !tr || !race) return { ok: false, message: '希望を伝えられませんでした。' };

    if (h.fatigue >= 60) {
      pushTrainerMessage(tr.name, h.name + 'への「' + race.name + '」出走希望ですが、疲労が残っているため予定通りには進められません。体調優先で調整します。');
      K.saveGame();
      return { ok: false, message: '調教師から「疲労のため予定通りに進められない」と連絡がありました。' };
    }

    var acceptRate = tr.aggressive ? 0.78 : 0.65;
    if (Math.random() < acceptRate) {
      h.plannedRaceId = race.id;
      pushTrainerMessage(tr.name, '承知しました！' + h.name + 'はオーナーご希望の「' + race.name + '」を目標に仕上げていきます。');
      K.saveGame();
      return { ok: true, message: '調教師が希望レースを承諾しました！' };
    } else {
      pushTrainerMessage(tr.name, 'ご希望の「' + race.name + '」も検討しましたが、今の成長段階を考えると私の提案レースの方が合っています。今回は見送らせてください。');
      K.saveGame();
      return { ok: false, message: '調教師の方針により、今回は提案レースが優先されました。' };
    }
  }

  // 月進行時のお任せ調教（レースでは伸びない走力系を厩舎で育成）
  K.on('monthChanged', function () {
    var st = K.getState();
    if (!st) return;
    st.ownedHorses.forEach(function (h) {
      if (h.role !== 'active' || !h.trainerId) return;
      var tr = K.getById('trainers', h.trainerId);
      if (!tr) return;

      var growFactor = (h.stats.growth || 60) / 70;
      var keys = ['stamina', 'speed', 'burst', 'guts', 'temper'];

      keys.forEach(function (k) {
        if (tr.type === 'ignore_max' && h.stats[k] >= 95) return; // MAX到達項目は無視
        var gain = (0.8 + Math.random() * 1.4) * growFactor * (tr.weights[k] || 1.0);
        h.stats[k] = Math.min(99, Math.round(h.stats[k] + gain));
      });

      // 疲労が溜まりすぎたら予定変更を通知
      if (h.fatigue >= 65 && h.plannedRaceId) {
        pushTrainerMessage(tr.name, h.name + 'の疲れが抜け切らないため、予定していたレースは一度白紙にして休養を挟みます。');
        h.plannedRaceId = null;
      } else if (!h.plannedRaceId) {
        proposeNextRace(h);
      }
    });
  });

  global.TrainerPlugin = {
    getUnlockedTrainers: getUnlockedTrainers,
    enrollHorse: enrollHorse,
    getGroomComments: getGroomComments,
    proposeNextRace: proposeNextRace,
    requestDesiredRace: requestDesiredRace,
    pushTrainerMessage: pushTrainerMessage
  };
})(window);
