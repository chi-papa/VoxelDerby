(function (global) {
  'use strict';

  var K = global.VoxelDerbyKernel;

  var COATS = [
    '鹿毛','黒鹿毛','青鹿毛','青毛','栗毛','栃栗毛','尾花栗毛','芦毛',
    '白毛','黒芦毛','紅芦毛','月毛','河原毛','佐目毛','薄墨毛','銀栗毛',
    'シャンパン','粕毛','桜白毛','翡翠アッシュ','群青ナイト','黄金ソレイユ','ローズブロンズ','ラベンダー'
  ];
  var PATTERNS = [
    'solid','dapple','tobiano','overo','blanket','leopard','roan_frost','dun_primitive',
    'snowflake','brindle','cow_patch','half_bicolor','lightning','stardust','sakura_petals','checker_flank'
  ];
  var FACE_MARKS = ['none','star','stripe','blaze','snip','star_snip','bald_face','apron'];
  var LEG_MARKS = ['none','front_right','front_left','front_both','hind_both','four_white','high_socks'];
  var STAT_KEYS = ['stamina','speed','burst','guts','temper','growth','libido'];
  var CROSS_COLORS = ['#dc2626', '#7c3aed', '#0284c7', '#d97706', '#059669'];

  var PRE = ['カゼノ','ソラノ','サクラ','アカツキ','ギンガ','ヒスイ','コガネ','シロガネ','アオバノ','クレナイ','ツキカゲ','ホシゾラ','リュウセイ','コハク'];
  var SUF = ['ミライ','キセキ','ツバサ','オウジャ','ファルコン','シズク','ノヴァ','エトワール','メロディ','ブレイズ','スター','カグラ','タイタン','ティアラ'];

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(v))); }

  // -------------------------------------------------------------------------
  // 1. 祖先馬データ（始祖12頭 ＋ 中間世代14頭）※初期牝馬の親 m_m01 / m_f01 も含む
  // -------------------------------------------------------------------------
  var FOUNDERS = [
    ['f_m0', 'ソラノテイオウ',     'male',   '王道芝クラシック', '鹿毛'],
    ['f_m1', 'カゼノハヤブサ',     'male',   'スプリントマイル', '青毛'],
    ['f_m2', 'ゴウエンオー',       'male',   'ダート重戦車',     '栗毛'],
    ['f_m3', 'ヴァルハラキング',   'male',   '欧州ステイヤー',   '栃栗毛'],
    ['f_m4', 'ミッドナイトサン',   'male',   '米国スピード万能', '黒鹿毛'],
    ['f_m5', 'シロガネミカド',     'male',   '個性派・希少毛色', '白毛'],
    ['f_f0', 'ツキヨノマイ',       'female', '王道芝クラシック', '芦毛'],
    ['f_f1', 'スズランティアラ',   'female', 'スプリントマイル', '芦毛'],
    ['f_f2', 'アカネフローラ',     'female', 'ダート重戦車',     '栗毛'],
    ['f_f3', 'クロバラクイーン',   'female', '欧州ステイヤー',   '青毛'],
    ['f_f4', 'コハクマイ',         'female', '米国スピード万能', '月毛'],
    ['f_f5', 'シロガネミスト',     'female', '個性派・希少毛色', '白毛']
  ];
  FOUNDERS.forEach(function (f) {
    K.register('horses', {
      id: f[0], name: f[1], sex: f[2], role: 'founder',
      line: f[3], coat: f[4], sireId: null, damId: null
    });
  });

  var ANCESTORS = [
    ['anc_m_0', 'ソラノカゼ',       'male',   '王道芝クラシック', '鹿毛',   'f_m0', 'f_f0'],
    ['anc_m_1', 'ハヤブサジェット', 'male',   'スプリントマイル', '青毛',   'f_m1', 'f_f1'],
    ['anc_m_2', 'ゴウエンレックス', 'male',   'ダート重戦車',     '栗毛',   'f_m2', 'f_f2'],
    ['anc_m_3', 'ヴァルハラシオン', 'male',   '欧州ステイヤー',   '栃栗毛', 'f_m3', 'f_f3'],
    ['anc_m_4', 'ミッドナイトエース','male',  '米国スピード万能', '黒鹿毛', 'f_m4', 'f_f4'],
    ['anc_m_5', 'シロガネオー',     'male',   '個性派・希少毛色', '白毛',   'f_m5', 'f_f5'],
    ['anc_f_0', 'サクラノキリ',     'female', '王道芝クラシック', '鹿毛',   'f_m0', 'f_f0'],
    ['anc_f_1', 'スズランカゼ',     'female', 'スプリントマイル', '芦毛',   'f_m1', 'f_f1'],
    ['anc_f_2', 'アカツキソラ',     'female', 'ダート重戦車',     '栗毛',   'f_m2', 'f_f2'],
    ['anc_f_3', 'ヴァルハラリリー', 'female', '欧州ステイヤー',   '青毛',   'f_m3', 'f_f3'],
    ['anc_f_4', 'コハクウィング',   'female', '米国スピード万能', '月毛',   'f_m4', 'f_f4'],
    ['anc_f_5', 'シロガネリリー',   'female', '個性派・希少毛色', '白毛',   'f_m5', 'f_f5'],
    // 初期牝馬の両親（ソラノテイオウ系＆スズラン系）
    ['m_m01',   'アオバノヒカリ',   'male',   '王道芝クラシック', '黒鹿毛', 'f_m0', 'f_f1'],
    ['m_f01',   'カゼノシオリ',     'female', '王道芝クラシック', '芦毛',   'f_m1', 'f_f0']
  ];
  ANCESTORS.forEach(function (a) {
    K.register('horses', {
      id: a[0], name: a[1], sex: a[2], role: 'ancestor',
      line: a[3], coat: a[4], sireId: a[5], damId: a[6]
    });
  });

  // -------------------------------------------------------------------------
  // 2. 種牡馬ラインナップ（22頭）
  // -------------------------------------------------------------------------
  var STALLION_SEEDS = [
    ['s01','カゼノオウジャ','王道芝クラシック',9,1600,'芦毛','dapple','stalker','turf','classic','normal',[88,93,95,91,89,88,88],'芝クラシックの王者。キレと操縦性を伝える。','anc_m_0','anc_f_0'],
    ['s02','アオバノキセキ','王道芝クラシック',7,1200,'黒鹿毛','solid','front','turf','classic','normal',[88,91,90,89,91,87,91],'安定した先行力を持つ若きエース。','m_m01','anc_f_4'],
    ['s03','ホシゾラノカケハシ','王道芝クラシック',11,750,'鹿毛','solid','front','turf','middle','normal',[85,92,90,87,85,86,84],'中距離芝の万能スピード型。','anc_m_0','anc_f_3'],
    ['s04','テイオウノツバサ','王道芝クラシック',18,1400,'鹿毛','blaze','stalker','turf','classic','late',[86,93,94,92,86,92,62],'高齢で受胎難だが大物を出す伝説的種牡馬。','anc_m_0','anc_f_5'],
    ['s05','ギンガファルコン','スプリントマイル',8,1100,'鹿毛','solid','escape','turf','sprint','early',[76,96,91,84,82,82,94],'電光石火のスプリント王。','anc_m_1','anc_f_1'],
    ['s06','クレナイノヤイバ','スプリントマイル',6,680,'栗毛','blaze','escape','any','sprint','early',[72,95,88,85,68,80,90],'スタート特化の韋駄天。','anc_m_1','anc_f_2'],
    ['s07','ギンガミサイル','スプリントマイル',5,240,'芦毛','solid','stalker','turf','mile','normal',[81,91,89,85,86,85,96],'手頃な種付け料で人気の新種牡馬。','anc_m_1','anc_f_0'],
    ['s08','クロガネライジン','ダート重戦車',10,1500,'青毛','solid','front','dirt','mile','early',[83,91,84,94,76,84,90],'砂上最強の漆黒ダート王者。','anc_m_2','anc_f_2'],
    ['s09','リュウジンバスター','ダート重戦車',8,640,'青鹿毛','solid','front','dirt','middle','normal',[87,88,83,92,82,86,88],'2000m級ダートを押し切る重戦車。','anc_m_2','anc_f_4'],
    ['s10','コハクジャガー','ダート重戦車',6,180,'栃栗毛','solid','escape','dirt','mile','early',[82,89,83,90,79,83,93],'堅実でコスパ抜群のダート馬。','anc_m_2','anc_f_1'],
    ['s11','ヴァルハラロード','欧州ステイヤー',14,1350,'栃栗毛','solid','closer','turf','long','late',[96,87,90,94,79,94,76],'長距離で無双する欧州系大種牡馬。','anc_m_3','anc_f_3'],
    ['s12','ヒスイノミカド','欧州ステイヤー',20,1800,'青鹿毛','solid','stalker','turf','long','late',[98,86,88,93,95,96,54],'老雄ながら圧倒的な底力を伝える。','anc_m_3','anc_f_0'],
    ['s13','エメラルドナイト','欧州ステイヤー',7,320,'芦毛','dapple','front','turf','long','late',[91,87,88,89,87,90,90],'連銭芦毛の先行ステイヤー。','anc_m_3','anc_f_5'],
    ['s14','ミッドナイトブレイズ','米国スピード万能',8,1250,'黒鹿毛','solid','front','any','mile','early',[82,93,87,87,84,85,95],'芝ダート兼用のスピード型。','anc_m_4','anc_f_4'],
    ['s15','アメリカンコメット','米国スピード万能',5,120,'栗毛','blaze','escape','any','mile','early',[82,90,84,88,82,84,98],'格安でスピードを補強できる新星。','anc_m_4','anc_f_2'],
    ['s16','シロガネノツバサ','個性派・希少毛色',7,1450,'白毛','solid','stalker','turf','middle','normal',[85,91,93,87,89,89,84],'純白のアイドル種牡馬。','anc_m_5','anc_f_5'],
    ['s17','ピントレジェンド','個性派・希少毛色',6,480,'河原毛','tobiano','front','any','mile','early',[80,90,87,86,77,86,88],'華やかなブチ柄を伝える快速馬。','anc_m_5','anc_f_4'],
    ['s18','レオパードキング','個性派・希少毛色',12,540,'粕毛','leopard','closer','any','middle','late',[85,90,93,88,79,90,76],'斑点模様と鋭い追込脚質。','anc_m_5','anc_f_3'],
    ['s19','ミッドナイトスター','個性派・希少毛色',8,920,'群青ナイト','stardust','stalker','turf','long','normal',[86,90,92,88,84,88,85],'夜空に星屑が瞬く希少種牡馬。','anc_m_4','anc_f_5'],
    ['s20','サクラブリザード','個性派・希少毛色',6,880,'桜白毛','sakura_petals','escape','turf','sprint','early',[76,94,91,85,78,84,88],'桜吹雪を纏う個性派スプリンター。','anc_m_1','anc_f_5'],
    ['s21','サンダーボルト','個性派・希少毛色',7,760,'群青ナイト','lightning','front','any','mile','early',[80,92,88,89,64,86,88],'体側に稲妻が走る気性難の怪物。','anc_m_2','anc_f_4'],
    ['s22','コガネノタイヨウ','個性派・希少毛色',5,80,'黄金ソレイユ','roan_frost','front','any','middle','normal',[82,90,88,86,82,88,92],'破格の80万円で希少色を狙える新星。','anc_m_5','anc_f_0']
  ];

  STALLION_SEEDS.forEach(function (s) {
    K.register('horses', {
      id: s[0], name: s[1], sex: 'male', role: 'stallion',
      line: s[2], age: s[3], rightsPrice: s[4],
      coat: s[5], pattern: s[6], faceMark: pick(FACE_MARKS), legMark: pick(LEG_MARKS),
      style: s[7], surface: s[8], distance: s[9], growthType: s[10],
      sireId: s[13], damId: s[14],
      stats: { stamina: s[11][0], speed: s[11][1], burst: s[11][2], guts: s[11][3], temper: s[11][4], growth: s[11][5], libido: s[11][6] },
      memo: s[12]
    });
  });

  // レジストリ＋所有馬の両方から馬を検索
  function findHorseAny(id) {
    if (!id) return null;
    var regH = K.getById('horses', id);
    if (regH) return regH;
    var st = K.getState();
    if (st && st.ownedHorses) {
      return st.ownedHorses.find(function (h) { return h.id === id; }) || null;
    }
    return null;
  }

  // 産駒の3代血統表（14枠：gen1[2], gen2[4], gen3[8]）を構築
  function buildPedigree3Gen(sireId, damId) {
    var s = findHorseAny(sireId);
    var d = findHorseAny(damId);
    var ss = s ? findHorseAny(s.sireId) : null;
    var sd = s ? findHorseAny(s.damId) : null;
    var ds = d ? findHorseAny(d.sireId) : null;
    var dd = d ? findHorseAny(d.damId) : null;
    return {
      gen1: [s, d],
      gen2: [ss, sd, ds, dd],
      gen3: [
        ss ? findHorseAny(ss.sireId) : null, ss ? findHorseAny(ss.damId) : null,
        sd ? findHorseAny(sd.sireId) : null, sd ? findHorseAny(sd.damId) : null,
        ds ? findHorseAny(ds.sireId) : null, ds ? findHorseAny(ds.damId) : null,
        dd ? findHorseAny(dd.sireId) : null, dd ? findHorseAny(dd.damId) : null
      ]
    };
  }

  // 3代以内のインブリード（クロス）自動解析
  function analyzeInbreeding(sireId, damId) {
    var tree = buildPedigree3Gen(sireId, damId);
    var occ = {};
    function rec(h, side, gen) {
      if (!h) return;
      if (!occ[h.id]) occ[h.id] = { horse: h, sG: [], dG: [] };
      if (side === 's') occ[h.id].sG.push(gen); else occ[h.id].dG.push(gen);
    }
    rec(tree.gen1[0], 's', 1); rec(tree.gen1[1], 'd', 1);
    rec(tree.gen2[0], 's', 2); rec(tree.gen2[1], 's', 2);
    rec(tree.gen2[2], 'd', 2); rec(tree.gen2[3], 'd', 2);
    for (var i = 0; i < 4; i++) rec(tree.gen3[i], 's', 3);
    for (var j = 4; j < 8; j++) rec(tree.gen3[j], 'd', 3);

    var crosses = [];
    var cIdx = 0;
    Object.keys(occ).forEach(function (id) {
      var it = occ[id];
      if (it.sG.length > 0 && it.dG.length > 0) {
        var labels = [];
        it.sG.forEach(function (g1) {
          it.dG.forEach(function (g2) {
            labels.push(g1 + '×' + g2);
          });
        });
        crosses.push({
          ancestorId: id,
          ancestorName: it.horse.name,
          label: labels.join('・'),
          color: CROSS_COLORS[cIdx++ % CROSS_COLORS.length]
        });
      }
    });
    return { tree: tree, crosses: crosses };
  }

  function rollSoldOutStallions() {
    var st = K.getState();
    if (!st) return;
    var rate = global.GAME_BALANCE_CONFIG.breeding.soldOutRate;
    var stallions = K.getRegistry('horses').filter(function (h) { return h.role === 'stallion'; });
    st.soldOutStallions = stallions
      .filter(function (s) { return s.rightsPrice >= 600 && Math.random() < rate; })
      .map(function (s) { return s.id; });
  }

  function isSoldOut(stallionId) {
    var st = K.getState();
    return !!(st && st.soldOutStallions && st.soldOutStallions.indexOf(stallionId) !== -1);
  }

  // 受胎率計算（UIには定性ラベルのみ返し、数値は隠す）
  function evaluateConception(sire, dam) {
    var info = analyzeInbreeding(sire.id, dam.id);
    var base = 74;
    var damAgeMod = dam.age <= 8 ? 4 : (dam.age <= 11 ? 0 : (dam.age <= 14 ? -10 : -22));
    var sireAgeMod = sire.age <= 13 ? 2 : (sire.age <= 16 ? -3 : -10);
    var libidoMod = Math.round(((dam.stats.libido - 75) * 0.6) + ((sire.stats.libido - 75) * 0.35));
    var inbreedPen = info.crosses.length * 5;
    var pct = clamp(base + damAgeMod + sireAgeMod + libidoMod - inbreedPen, 15, 95);
    var label = pct >= 80 ? '期待大' : (pct >= 62 ? '標準的' : 'やや難受胎');
    return { pct: pct, label: label, crosses: info.crosses, tree: info.tree };
  }

  function generateHorseName(sex) {
    var name = pick(PRE) + pick(SUF);
    if (sex === 'female' && Math.random() < 0.3) name = pick(PRE) + pick(['ヒメ','シズク','ティアラ','フローラ','メロディ']);
    return name;
  }

  function executeBreeding(damId, stallionId) {
    var st = K.getState();
    if (!st) return { ok: false, message: 'ゲームデータがありません。' };
    if (st.month !== 4 && st.month !== 5) return { ok: false, message: '種付けは4月・5月のみ実施できます。' };
    if (isSoldOut(stallionId)) return { ok: false, message: 'この種牡馬は今年度「売り切れ（満口）」のため種付けできません。' };

    var dam = st.ownedHorses.find(function (h) { return h.id === damId; });
    var sire = K.getById('horses', stallionId);
    if (!dam || !sire) return { ok: false, message: '対象の馬が見つかりません。' };
    if (dam.pregnant) return { ok: false, message: dam.name + 'はすでに受胎しています。' };

    var fee = sire.rightsPrice;
    if (st.funds < fee) return { ok: false, message: '資金が不足しています（必要：' + K.formatFunds(fee) + '）。' };

    var conc = evaluateConception(sire, dam);
    var conceived = (Math.random() * 100) < conc.pct;
    var deposit = Math.round(fee * global.GAME_BALANCE_CONFIG.breeding.depositRate);

    if (!conceived) {
      st.funds -= deposit;
      K.saveGame();
      return {
        ok: true, conceived: false, paid: deposit,
        message: '残念、不受胎でした（手付金 ' + K.formatFunds(deposit) + ' 消費）。5月であれば再挑戦できます。'
      };
    }

    st.funds -= fee;
    dam.pregnant = {
      sireId: sire.id,
      sireName: sire.name,
      crossCount: conc.crosses.length,
      dueYear: st.year + 1,
      dueMonth: 4
    };
    K.saveGame();
    K.emit('breedingCompleted', { dam: dam, sire: sire, fee: fee });
    return {
      ok: true, conceived: true, paid: fee,
      message: dam.name + ' × ' + sire.name + ' が受胎しました！来年4月に0歳馬が誕生します。'
    };
  }

  function processBirths() {
    var st = K.getState();
    if (!st || st.month !== 4) return [];
    var born = [];

    st.ownedHorses.forEach(function (dam) {
      if (!dam.pregnant || dam.pregnant.dueYear !== st.year) return;
      var sire = K.getById('horses', dam.pregnant.sireId);
      if (!sire) { dam.pregnant = null; return; }

      var sex = Math.random() < 0.5 ? 'male' : 'female';
      var stats = {};
      var miracle = (Math.random() < 0.14) ? 18 : 0;
      var inbreedBonus = Math.min(10, (dam.pregnant.crossCount || 0) * 5);

      STAT_KEYS.forEach(function (k) {
        var base = Math.round((sire.stats[k] * 0.58) + (dam.stats[k] * 0.42));
        var rand = Math.round((Math.random() * 2 - 1) * 9);
        var adj = (k === 'temper' && inbreedBonus > 0) ? -7 : (inbreedBonus + miracle);
        stats[k] = clamp(base + rand + adj, 15, 99);
      });

      var coat = Math.random() < 0.12 ? pick(COATS) : (Math.random() < 0.5 ? sire.coat : dam.coat);
      var pattern = Math.random() < 0.25 ? pick(PATTERNS) : (Math.random() < 0.5 ? sire.pattern : dam.pattern);

      var foal = {
        id: 'horse_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        name: generateHorseName(sex),
        sex: sex,
        role: 'young',
        age: 0,
        coat: coat,
        pattern: pattern,
        faceMark: pick(FACE_MARKS),
        legMark: pick(LEG_MARKS),
        style: Math.random() < 0.5 ? sire.style : dam.style,
        surface: Math.random() < 0.5 ? sire.surface : dam.surface,
        distance: Math.random() < 0.5 ? sire.distance : dam.distance,
        growthType: Math.random() < 0.5 ? sire.growthType : dam.growthType,
        sireId: sire.id,
        damId: dam.id,
        sireName: sire.name,
        damName: dam.name,
        fatigue: 0,
        lastRaceMonthIndex: null,
        trainerId: null,
        jockeyId: null,
        plannedRaceId: null,
        stats: stats,
        memo: sire.name + ' × ' + dam.name + ' の産駒。' + (miracle > 0 ? '牧場スタッフも目を見張るオーラを放っている。' : '元気に牧場を駆け回っている。')
      };

      st.ownedHorses.push(foal);
      dam.pregnant = null;
      born.push(foal);
    });

    if (born.length) {
      K.saveGame();
      K.toast('🎉 ' + born.length + '頭の0歳馬が誕生しました！');
    }
    return born;
  }

  function generateJulyFoalSale() {
    var st = K.getState();
    if (!st) return [];
    var stallions = K.getRegistry('horses').filter(function (h) { return h.role === 'stallion'; });
    var list = [];

    for (var i = 0; i < 6; i++) {
      var sire = pick(stallions);
      var sex = Math.random() < 0.5 ? 'male' : 'female';
      var tierRoll = Math.random();
      var price = tierRoll > 0.75 ? (3200 + Math.floor(Math.random() * 2500)) : (1200 + Math.floor(Math.random() * 1800));
      price = Math.round(price / 100) * 100;

      var stats = {};
      var qualityOffset = tierRoll > 0.75 ? 8 : (tierRoll < 0.25 ? -6 : 0);
      STAT_KEYS.forEach(function (k) {
        stats[k] = clamp(sire.stats[k] - 10 + qualityOffset + Math.round((Math.random() * 2 - 1) * 10), 25, 96);
      });

      var coat = Math.random() < 0.35 ? pick(COATS) : sire.coat;
      var pattern = Math.random() < 0.5 ? pick(PATTERNS) : sire.pattern;
      var comment = (stats.speed + stats.burst > 160)
        ? 'バネのある動きが目を引く好馬体。将来が楽しみな一頭。'
        : (stats.stamina > 82 ? '胸前が深く、長い距離でも粘り強そうな骨格をしている。' : '均整の取れたバランス型。成長次第で化ける可能性あり。');

      list.push({
        id: 'sale_foal_' + st.year + '_' + i,
        name: generateHorseName(sex),
        sex: sex,
        role: 'young',
        age: 0,
        price: price,
        coat: coat,
        pattern: pattern,
        faceMark: pick(FACE_MARKS),
        legMark: pick(LEG_MARKS),
        style: sire.style,
        surface: sire.surface,
        distance: sire.distance,
        growthType: sire.growthType,
        sireId: sire.id,
        damId: 'anc_f_' + (i % 6),
        sireName: sire.name,
        damName: pick(PRE) + 'クイーン',
        fatigue: 0,
        lastRaceMonthIndex: null,
        trainerId: null,
        jockeyId: null,
        plannedRaceId: null,
        stats: stats,
        memo: comment,
        sold: false
      });
    }

    st.foalMarket = list;
    K.saveGame();
    return list;
  }

  function buySaleFoal(saleId) {
    var st = K.getState();
    if (!st || st.month !== 7) return { ok: false, message: '当歳馬の購入は7月のみ可能です。' };
    var item = (st.foalMarket || []).find(function (f) { return f.id === saleId && !f.sold; });
    if (!item) return { ok: false, message: 'その馬はすでに売却済みです。' };
    if (st.funds < item.price) return { ok: false, message: '資金が不足しています。' };

    st.funds -= item.price;
    item.sold = true;
    var horse = JSON.parse(JSON.stringify(item));
    delete horse.price;
    delete horse.sold;
    horse.id = 'horse_bought_' + Date.now();
    st.ownedHorses.push(horse);
    K.saveGame();
    K.emit('foalPurchased', horse);
    return { ok: true, horse: horse, message: '当歳馬「' + horse.name + '」を購入しました！' };
  }

  K.on('breedingSeasonOpened', function () {
    rollSoldOutStallions();
    processBirths();
  });
  K.on('foalSaleOpened', function () {
    generateJulyFoalSale();
  });
  K.on('gameStarted', function () {
    rollSoldOutStallions();
  });

  global.PedigreePlugin = {
    COATS: COATS,
    PATTERNS: PATTERNS,
    buildPedigree3Gen: buildPedigree3Gen,
    analyzeInbreeding: analyzeInbreeding,
    isSoldOut: isSoldOut,
    evaluateConception: evaluateConception,
    executeBreeding: executeBreeding,
    generateJulyFoalSale: generateJulyFoalSale,
    buySaleFoal: buySaleFoal
  };
})(window);
