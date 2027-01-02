(function (global) {
  'use strict';

  var K = global.VoxelDerbyKernel;

  var RACES = [
    // JRA GI 代表レース
    { id: 'february_s',    name: 'フェブラリーS',     grade: 'GI',   category: 'jra_g1',   month: 2,  courseId: 'tokyo',    courseName: '東京競馬場',   surface: 'dirt', distance: 1600, prize: 12000 },
    { id: 'osaka_hai',     name: '大阪杯',            grade: 'GI',   category: 'jra_g1',   month: 4,  courseId: 'hanshin',  courseName: '阪神競馬場',   surface: 'turf', distance: 2000, prize: 20000 },
    { id: 'satsuki_sho',   name: '皐月賞',            grade: 'GI',   category: 'jra_g1',   month: 4,  courseId: 'nakayama', courseName: '中山競馬場',   surface: 'turf', distance: 2000, prize: 20000 },
    { id: 'tenno_spring',  name: '天皇賞（春）',      grade: 'GI',   category: 'jra_g1',   month: 5,  courseId: 'kyoto',    courseName: '京都競馬場',   surface: 'turf', distance: 2400, prize: 22000 },
    { id: 'tokyo_yushun',  name: '日本ダービー',      grade: 'GI',   category: 'jra_g1',   month: 5,  courseId: 'tokyo',    courseName: '東京競馬場',   surface: 'turf', distance: 2400, prize: 30000 },
    { id: 'takarazuka',    name: '宝塚記念',          grade: 'GI',   category: 'jra_g1',   month: 6,  courseId: 'hanshin',  courseName: '阪神競馬場',   surface: 'turf', distance: 2200, prize: 22000 },
    { id: 'kokura_summer', name: '真夏の小倉大賞典',  grade: 'GI',   category: 'jra_g1',   month: 8,  courseId: 'kokura',   courseName: '小倉競馬場',   surface: 'turf', distance: 2000, prize: 15000 },
    { id: 'tenno_autumn',  name: '天皇賞（秋）',      grade: 'GI',   category: 'jra_g1',   month: 10, courseId: 'tokyo',    courseName: '東京競馬場',   surface: 'turf', distance: 2000, prize: 22000 },
    { id: 'japan_cup',     name: 'ジャパンカップ',    grade: 'GI',   category: 'jra_g1',   month: 11, courseId: 'tokyo',    courseName: '東京競馬場',   surface: 'turf', distance: 2400, prize: 50000 },
    { id: 'ooi_twinkle',   name: '東京大賞典(大井)',  grade: 'GI',   category: 'jra_g1',   month: 12, courseId: 'ooi',      courseName: '大井競馬場',   surface: 'dirt', distance: 2000, prize: 15000 },
    { id: 'arima_kinen',   name: '有馬記念',          grade: 'GI',   category: 'jra_g1',   month: 12, courseId: 'nakayama', courseName: '中山競馬場',   surface: 'turf', distance: 2500, prize: 50000 },

    // 最終目標：オリジナル特別レース（勝利で目標達成！）
    { id: 'orig_marchen',  name: 'メルヘン直線スプリント', grade: 'ORG', category: 'original', month: 4,  courseId: 'marchen',        courseName: 'メルヘン直線1200m', surface: 'turf', distance: 1200, prize: 25000, isGoalTarget: true },
    { id: 'orig_keirin',   name: '競輪バンクGP',           grade: 'ORG', category: 'original', month: 7,  courseId: 'keirin_bank',    courseName: '競輪バンク400m',    surface: 'any',  distance: 1600, prize: 30000, isGoalTarget: true },
    { id: 'orig_skyline',  name: '天空林道クラシック',     grade: 'ORG', category: 'original', month: 9,  courseId: 'alpine_skyline', courseName: '天空のアルプス林道', surface: 'dirt', distance: 2900, prize: 35000, isGoalTarget: true },
    { id: 'orig_italia',   name: '夕焼けイタリア大賞',     grade: 'ORG', category: 'original', month: 10, courseId: 'tramonto',       courseName: '夕焼けのイタリア',   surface: 'any',  distance: 1800, prize: 40000, isGoalTarget: true },
    { id: 'orig_alpine',   name: 'アルパイン激坂王決定戦', grade: 'ORG', category: 'original', month: 11, courseId: 'alpine_peak',    courseName: '山岳激坂オーバル',   surface: 'turf', distance: 1600, prize: 40000, isGoalTarget: true }
  ];

  RACES.forEach(function (r) { K.register('races', r); });
})(window);
